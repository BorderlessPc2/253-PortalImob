import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import { Request, Response } from 'express';

admin.initializeApp();

const db = admin.firestore();

// Token de acesso do Mercado Pago (configurar via variável de ambiente)
const MERCADOPAGO_ACCESS_TOKEN = functions.config().mercadopago?.access_token || 
  process.env.MERCADOPAGO_ACCESS_TOKEN || 
  'TEST-8632555556540119-011516-cc423d750824d2e213f5fc1b210a3087-1166777199';

const MERCADOPAGO_API_URL = 'https://api.mercadopago.com';

// Token secreto para autenticação interna entre funções
const INTERNAL_API_TOKEN = functions.config().internal?.api_token || 
  process.env.INTERNAL_API_TOKEN || 
  'internal-secret-token-change-in-production';

/**
 * Interface para eventos do webhook processados (para idempotência)
 */
interface ProcessedEvent {
  id: string;
  paymentId: string;
  status: string;
  processedAt: Date;
  subscriptionId?: string;
  userId?: string;
}

/**
 * Log de eventos do webhook
 */
interface WebhookLog {
  eventType: string;
  paymentId?: string;
  subscriptionId?: string;
  userId?: string;
  status: string;
  message: string;
  error?: string;
  timestamp: Date;
}

/**
 * Log simples de eventos
 */
async function logEvent(log: Omit<WebhookLog, 'timestamp'>): Promise<void> {
  try {
    await db.collection('webhook_logs').add({
      ...log,
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });
    console.log(`[WEBHOOK LOG] ${log.eventType}: ${log.message}`);
  } catch (error) {
    console.error('Erro ao registrar log:', error);
  }
}

/**
 * Verifica se um evento já foi processado (idempotência)
 */
async function isEventProcessed(eventId: string): Promise<boolean> {
  try {
    const eventRef = db.collection('processed_webhook_events').doc(eventId);
    const eventDoc = await eventRef.get();
    return eventDoc.exists;
  } catch (error) {
    console.error('Erro ao verificar evento processado:', error);
    return false;
  }
}

/**
 * Marca um evento como processado
 */
async function markEventAsProcessed(
  eventId: string,
  paymentId: string,
  status: string,
  subscriptionId?: string,
  userId?: string
): Promise<void> {
  try {
    const eventData: ProcessedEvent = {
      id: eventId,
      paymentId,
      status,
      processedAt: new Date(),
      subscriptionId,
      userId,
    };
    await db.collection('processed_webhook_events').doc(eventId).set(eventData);
  } catch (error) {
    console.error('Erro ao marcar evento como processado:', error);
  }
}

/**
 * Busca informações do pagamento na API do Mercado Pago
 */
async function getPaymentFromMercadoPago(paymentId: string): Promise<any> {
  const response = await fetch(`${MERCADOPAGO_API_URL}/v1/payments/${paymentId}`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${MERCADOPAGO_ACCESS_TOKEN}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Erro ao buscar pagamento: ${response.statusText}`);
  }

  return await response.json();
}

/**
 * Extrai subscriptionId e userId do external_reference
 */
function parseExternalReference(externalRef: string): { subscriptionId?: string; userId?: string } {
  if (!externalRef) {
    return {};
  }

  // Formato esperado: "subscriptionId|userId"
  const parts = externalRef.split('|');
  if (parts.length === 2) {
    return {
      subscriptionId: parts[0],
      userId: parts[1],
    };
  }

  // Fallback: tentar identificar se começa com "user_"
  if (externalRef.startsWith('user_')) {
    const userId = externalRef.replace('user_', '').split('_')[0];
    return { userId };
  }

  return {};
}

/**
 * Mapeia planId para UserRole
 */
function mapPlanToRole(planId: string): 'basico' | 'impulsionar' | 'comercial' | null {
  const roleMap: Record<string, 'basico' | 'impulsionar' | 'comercial'> = {
    basic: 'basico',
    impulsionar: 'impulsionar',
    comercial: 'comercial',
  };
  return roleMap[planId] || null;
}

/**
 * Chama a API interna para atualizar a role do usuário
 */
async function updateUserRoleViaAPI(
  userId: string,
  role: 'basico' | 'impulsionar' | 'comercial',
  isActive: boolean = true
): Promise<void> {
  try {
    // Obter a URL base da função
    // Em produção: usa a URL do Firebase Functions
    // Em desenvolvimento local: usa localhost (se configurado)
    let functionUrl: string;
    
    if (process.env.FUNCTIONS_EMULATOR === 'true') {
      // Modo emulador local
      const emulatorHost = process.env.FUNCTIONS_EMULATOR_HOST || 'localhost';
      const emulatorPort = process.env.FUNCTIONS_EMULATOR_PORT || '5001';
      functionUrl = `http://${emulatorHost}:${emulatorPort}`;
    } else {
      // Produção: construir URL do Firebase Functions
      const projectId = process.env.GCLOUD_PROJECT || process.env.GCP_PROJECT;
      const region = process.env.FUNCTION_REGION || 'us-central1';
      
      if (projectId) {
        functionUrl = `https://${region}-${projectId}.cloudfunctions.net`;
      } else {
        // Fallback: tentar obter do Firebase config
        const projectConfig = functions.config().project;
        if (projectConfig?.id) {
          functionUrl = `https://${region}-${projectConfig.id}.cloudfunctions.net`;
        } else {
          throw new Error('Não foi possível determinar a URL da função. Configure GCLOUD_PROJECT ou FUNCTION_URL.');
        }
      }
    }
    
    // Construir URL completa do endpoint
    const updateRoleUrl = `${functionUrl}/updateUserRole`;
    
    console.log(`[API CALL] Chamando API para atualizar role: ${updateRoleUrl}`);
    
    const response = await fetch(updateRoleUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${INTERNAL_API_TOKEN}`,
      },
      body: JSON.stringify({
        userId,
        role,
        isActive,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ message: response.statusText }));
      throw new Error(`Erro ao atualizar role via API: ${errorData.message || response.statusText}`);
    }

    const result = await response.json();
    console.log(`[API CALL] Role do usuário ${userId} atualizada para ${role} via API:`, result);
  } catch (error: any) {
    console.error('[API CALL ERROR] Erro ao chamar API de atualização de role:', error);
    throw error;
  }
}

/**
 * Atualiza anúncios do usuário quando pagamento é aprovado
 * Ativa anúncios em draft/pending e adiciona featured conforme o plano
 */
async function updateUserAdvertisements(userId: string, planId: string): Promise<void> {
  try {
    const advertisementsRef = db.collection('advertisements');
    const snapshot = await advertisementsRef
      .where('advertiserId', '==', userId)
      .get();

    if (snapshot.empty) {
      console.log(`[ADVERTISEMENTS] Nenhum anúncio encontrado para o usuário ${userId}`);
      return;
    }

    // Definir se deve ativar featured baseado no plano
    const shouldBeFeatured = planId === 'comercial' || planId === 'impulsionar';

    let updatedCount = 0;
    const batch = db.batch();

    snapshot.forEach((doc) => {
      const adData = doc.data();
      
      // Atualizar apenas anúncios que estão em draft ou pending
      if (adData.status === 'draft' || adData.status === 'pending') {
        batch.update(doc.ref, {
          status: 'active',
          featured: shouldBeFeatured,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        updatedCount++;
      }
    });

    // Executar atualizações em batch
    if (updatedCount > 0) {
      await batch.commit();
      console.log(`[ADVERTISEMENTS] ${updatedCount} anúncio(s) do usuário ${userId} ativado(s) com featured=${shouldBeFeatured}`);
      
      await logEvent({
        eventType: 'advertisements_updated',
        userId,
        status: 'success',
        message: `${updatedCount} anúncio(s) ativado(s) para usuário ${userId} (planId=${planId}, featured=${shouldBeFeatured})`,
      });
    }
  } catch (error: any) {
    console.error('[ADVERTISEMENTS ERROR] Erro ao atualizar anúncios:', error);
    await logEvent({
      eventType: 'advertisements_updated',
      userId,
      status: 'error',
      message: 'Erro ao atualizar anúncios do usuário',
      error: error.message,
    });
    // Não lançar erro aqui para não quebrar o webhook principal
  }
}

/**
 * Atualiza status da assinatura e role do usuário quando pagamento é aprovado
 */
async function processApprovedPayment(
  subscriptionId: string,
  userId: string,
  paymentId: string,
  paymentData: any
): Promise<void> {
  try {
    // Buscar assinatura
    const subscriptionRef = db.collection('subscriptions').doc(subscriptionId);
    const subscriptionDoc = await subscriptionRef.get();

    if (!subscriptionDoc.exists) {
      throw new Error(`Assinatura ${subscriptionId} não encontrada`);
    }

    const subscriptionData = subscriptionDoc.data()!;
    const planId = subscriptionData.planId;

    // Mapear planId para role
    const newRole = mapPlanToRole(planId);
    if (!newRole) {
      throw new Error(`Plano ${planId} não mapeado para role`);
    }

    // Atualizar assinatura
    await subscriptionRef.update({
      paymentStatus: 'approved',
      paymentId,
      paymentMethod: paymentData.payment_method_id || undefined,
      isActive: true,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    // Atualizar usuário via API (mesmo que seja teste, deve atualizar a role)
    await updateUserRoleViaAPI(userId, newRole, true);

    // Atualizar anúncios do usuário
    await updateUserAdvertisements(userId, planId);

    await logEvent({
      eventType: 'payment_approved',
      paymentId,
      subscriptionId,
      userId,
      status: 'success',
      message: `Assinatura ${subscriptionId} ativada, usuário ${userId} atualizado para role ${newRole} e anúncios ativados`,
    });
  } catch (error: any) {
    await logEvent({
      eventType: 'payment_approved',
      paymentId,
      subscriptionId,
      userId,
      status: 'error',
      message: 'Erro ao processar pagamento aprovado',
      error: error.message,
    });
    throw error;
  }
}

/**
 * Endpoint HTTP para atualizar a role de um usuário
 * Endpoint: /updateUserRole
 */
export const updateUserRole = functions.https.onRequest(async (req: Request, res: Response) => {
  // Validar método POST
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Método não permitido' });
    return;
  }

  try {
    // Validar token de autenticação
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Token de autenticação não fornecido' });
      return;
    }

    const token = authHeader.split('Bearer ')[1];
    if (token !== INTERNAL_API_TOKEN) {
      res.status(403).json({ error: 'Token de autenticação inválido' });
      return;
    }

    const { userId, role, isActive } = req.body;

    if (!userId) {
      res.status(400).json({ error: 'userId é obrigatório' });
      return;
    }

    if (!role || !['basico', 'impulsionar', 'comercial'].includes(role)) {
      res.status(400).json({ error: 'role inválida. Deve ser: basico, impulsionar ou comercial' });
      return;
    }

    // Atualizar usuário no Firestore
    const userRef = db.collection('users').doc(userId);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      res.status(404).json({ error: `Usuário ${userId} não encontrado` });
      return;
    }

    const updateData: any = {
      role,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    if (isActive !== undefined) {
      updateData.isActive = isActive;
    }

    await userRef.update(updateData);

    await logEvent({
      eventType: 'user_role_updated',
      userId,
      status: 'success',
      message: `Role do usuário ${userId} atualizada para ${role} via API`,
    });

    res.status(200).json({
      message: 'Role do usuário atualizada com sucesso',
      userId,
      role,
      isActive: isActive !== undefined ? isActive : userDoc.data()?.isActive,
    });
    return;
  } catch (error: any) {
    await logEvent({
      eventType: 'user_role_update_error',
      status: 'error',
      message: 'Erro ao atualizar role do usuário',
      error: error.message,
    });

    console.error('Erro ao atualizar role do usuário:', error);
    res.status(500).json({
      error: 'Erro ao atualizar role do usuário',
      message: error.message,
    });
    return;
  }
});

/**
 * Exporta transações em formato CSV
 * Endpoint: /exportTransactionsCSV
 * Parâmetros: userId (query), status? (query), startDate? (query), endDate? (query)
 */
export const exportTransactionsCSV = functions.https.onRequest(async (req: Request, res: Response) => {
  try {
    // Validar método GET
    if (req.method !== 'GET') {
      res.status(405).json({ error: 'Método não permitido. Use GET.' });
      return;
    }

    // Extrair parâmetros
    const userId = req.query.userId as string;
    const status = (req.query.status as string) || undefined;
    const startDate = req.query.startDate as string | undefined;
    const endDate = req.query.endDate as string | undefined;

    // Validar userId obrigatório
    if (!userId) {
      res.status(400).json({ error: 'userId é obrigatório' });
      return;
    }

    // Construir query
    let query = db.collection('subscriptions').where('userId', '==', userId);

    // Aplicar filtro de status se fornecido
    if (status) {
      query = query.where('paymentStatus', '==', status);
    }

    // Buscar documentos
    const snapshot = await query.get();

    if (snapshot.empty) {
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.send('Nenhuma transação encontrada');
      return;
    }

    // Processar transações
    const transactions: any[] = [];

    snapshot.forEach((doc) => {
      const data = doc.data();
      const createdAt = data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt);

      // Aplicar filtro de período se fornecido
      if (startDate && createdAt < new Date(startDate)) {
        return;
      }
      if (endDate && createdAt > new Date(endDate)) {
        return;
      }

      transactions.push({
        id: doc.id,
        data: createdAt.toLocaleDateString('pt-BR'),
        horario: createdAt.toLocaleTimeString('pt-BR'),
        plano: data.planId,
        periodo: data.period === 'monthly' ? 'Mensal' : 'Anual',
        valor: (data.price / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
        status: mapPaymentStatus(data.paymentStatus),
        paymentId: data.paymentId || '-',
      });
    });

    // Gerar CSV
    const csv = generateCSV(transactions);

    // Retornar com headers corretos
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="transacoes_${userId}_${new Date().toISOString().split('T')[0]}.csv"`);
    res.send('\ufeff' + csv); // BOM para UTF-8
    return;
  } catch (error: any) {
    console.error('Erro ao exportar transações:', error);
    res.status(500).json({
      error: 'Erro ao exportar transações',
      message: error.message,
    });
    return;
  }
});

/**
 * Gera string CSV a partir de array de objetos
 */
function generateCSV(data: any[]): string {
  if (data.length === 0) {
    return 'Nenhum dado para exportar';
  }

  // Headers
  const headers = Object.keys(data[0]);
  const headerRow = headers
    .map((h) => `"${h}"`)
    .join(',');

  // Data rows
  const dataRows = data
    .map((row) =>
      headers
        .map((header) => {
          const value = row[header];
          // Escapar aspas duplas no conteúdo
          const escaped = String(value).replace(/"/g, '""');
          return `"${escaped}"`;
        })
        .join(',')
    )
    .join('\n');

  return `${headerRow}\n${dataRows}`;
}

/**
 * Mapeia status de pagamento para label legível
 */
function mapPaymentStatus(status: string): string {
  const statusMap: Record<string, string> = {
    pending: 'Pendente',
    approved: 'Aprovado',
    rejected: 'Rejeitado',
    cancelled: 'Cancelado',
    refunded: 'Reembolsado',
  };
  return statusMap[status] || status;
}

/**
 * Webhook do Mercado Pago
 * Endpoint: /webhook/mercadopago
 */
export const mercadoPagoWebhook = functions.https.onRequest(async (req: Request, res: Response) => {
  // Validar método POST
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Método não permitido' });
    return;
  }

  try {
    const { type, data } = req.body;

    await logEvent({
      eventType: 'webhook_received',
      status: 'info',
      message: `Webhook recebido: tipo=${type}, data_id=${data?.id}`,
    });

    // O Mercado Pago envia diferentes tipos de notificações
    // Para pagamentos, o tipo é "payment"
    if (type === 'payment') {
      const paymentId = data.id;

      if (!paymentId) {
        await logEvent({
          eventType: 'webhook_received',
          status: 'error',
          message: 'Payment ID não encontrado no webhook',
        });
        res.status(400).json({ error: 'Payment ID não encontrado' });
        return;
      }

      // Verificar idempotência
      const eventId = `payment_${paymentId}`;
      if (await isEventProcessed(eventId)) {
        await logEvent({
          eventType: 'webhook_received',
          paymentId,
          status: 'skipped',
          message: `Evento ${eventId} já foi processado (idempotência)`,
        });
        res.status(200).json({ message: 'Evento já processado' });
        return;
      }

      // Buscar informações do pagamento na API do Mercado Pago
      const paymentData = await getPaymentFromMercadoPago(paymentId);

      // Extrair subscriptionId e userId do external_reference
      const externalRef = paymentData.external_reference || '';
      const { subscriptionId, userId } = parseExternalReference(externalRef);

      if (!subscriptionId) {
        await logEvent({
          eventType: 'webhook_received',
          paymentId,
          status: 'error',
          message: `External reference não contém subscriptionId: ${externalRef}`,
        });
        res.status(400).json({ error: 'Subscription ID não encontrado' });
        return;
      }

      if (!userId) {
        await logEvent({
          eventType: 'webhook_received',
          paymentId,
          subscriptionId,
          status: 'error',
          message: `External reference não contém userId: ${externalRef}`,
        });
        res.status(400).json({ error: 'User ID não encontrado' });
        return;
      }

      const paymentStatus = paymentData.status;

      // Processar apenas pagamentos aprovados
      if (paymentStatus === 'approved') {
        await processApprovedPayment(
          subscriptionId,
          userId,
          paymentId,
          paymentData
        );

        // Marcar evento como processado
        await markEventAsProcessed(eventId, paymentId, paymentStatus, subscriptionId, userId);

        res.status(200).json({
          message: 'Pagamento aprovado processado com sucesso',
          subscriptionId,
          userId,
        });
        return;
      } else {
        // Outros status: apenas atualizar status da assinatura
        const subscriptionRef = db.collection('subscriptions').doc(subscriptionId);
        await subscriptionRef.update({
          paymentStatus: paymentStatus === 'pending' ? 'pending' :
                         paymentStatus === 'rejected' ? 'rejected' :
                         paymentStatus === 'cancelled' ? 'cancelled' :
                         paymentStatus === 'refunded' ? 'refunded' : 'pending',
          paymentId,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        await markEventAsProcessed(eventId, paymentId, paymentStatus, subscriptionId, userId);

        await logEvent({
          eventType: 'payment_status_updated',
          paymentId,
          subscriptionId,
          userId,
          status: 'success',
          message: `Status do pagamento atualizado para: ${paymentStatus}`,
        });

        res.status(200).json({
          message: `Status do pagamento atualizado: ${paymentStatus}`,
          subscriptionId,
        });
        return;
      }
    }

    // Outros tipos de notificação (preference, etc.)
    await logEvent({
      eventType: 'webhook_received',
      status: 'info',
      message: `Tipo de notificação não processado: ${type}`,
    });

    res.status(200).json({ message: 'Notificação recebida, mas não processada' });
    return;
  } catch (error: any) {
    await logEvent({
      eventType: 'webhook_error',
      status: 'error',
      message: 'Erro ao processar webhook',
      error: error.message,
    });

    console.error('Erro no webhook:', error);
    res.status(500).json({
      error: 'Erro ao processar webhook',
      message: error.message,
    });
    return;
  }
});
