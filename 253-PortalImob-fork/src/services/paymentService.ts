import { 
  collection, 
  doc, 
  setDoc, 
  getDoc,
  updateDoc,
  query,
  where,
  getDocs,
  serverTimestamp,
  Timestamp 
} from 'firebase/firestore';
import { db } from '../../firebase';
import { Subscription, PaymentPreference, MercadoPagoPreference, PaymentStatus, PaymentPeriod, UserRole } from '../types';
import { Linking } from 'react-native';

const COLLECTION_NAME = 'subscriptions';

const MERCADOPAGO_ACCESS_TOKEN = process.env.EXPO_PUBLIC_MERCADOPAGO_ACCESS_TOKEN || 'TEST-8632555556540119-011516-cc423d750824d2e213f5fc1b210a3087-1166777199';
const MERCADOPAGO_API_URL = 'https://api.mercadopago.com';
const MERCADOPAGO_CHECKOUT_URL = 'https://www.mercadopago.com.br/checkout/v1/redirect?pref_id=';


export async function createPaymentPreference(
  planId: 'basic' | 'impulsionar' | 'comercial',
  period: PaymentPeriod,
  userEmail: string,
  userName?: string,
  userId?: string,
  subscriptionId?: string
): Promise<PaymentPreference> {
  if (!MERCADOPAGO_ACCESS_TOKEN) {
    throw new Error('Token de acesso do Mercado Pago não configurado');
  }

  // Valores dos planos (em centavos)
  const planPrices: Record<string, { monthly: number; yearly: number }> = {
    basic: { monthly: 4990, yearly: 41916 },
    impulsionar: { monthly: 6990, yearly: 58716 },
    comercial: { monthly: 29990, yearly: 251916 },
  };

  const planNames: Record<string, string> = {
    basic: 'PLANO BASIC',
    impulsionar: 'PLANO IMPULSIONAR',
    comercial: 'PUBLI COMERCIAL',
  };

  const price = period === 'monthly' 
    ? planPrices[planId].monthly 
    : planPrices[planId].yearly;

  const planName = planNames[planId];
  const periodText = period === 'monthly' ? 'mensal' : 'anual';

  const preference: MercadoPagoPreference = {
    items: [
      {
        title: `${planName} - ${periodText}`,
        description: `Assinatura ${planName} - Período ${periodText}`,
        quantity: 1,
        unit_price: price / 100, 
      },
    ],
    payer: {
      email: userEmail,
      name: userName,
    },
    back_urls: {
      success: 'portalimob://payment/success',
      failure: 'portalimob://payment/failure',
      pending: 'portalimob://payment/pending',
    },
    auto_return: 'approved',
    payment_methods: {
      excluded_payment_types: [],
      excluded_payment_methods: [],
    },
    external_reference: subscriptionId && userId 
      ? `${subscriptionId}|${userId}` 
      : userId 
        ? `user_${userId}_${Date.now()}` 
        : undefined,
    notification_url: process.env.EXPO_PUBLIC_WEBHOOK_URL || undefined,
  };

  try {
    const response = await fetch(`${MERCADOPAGO_API_URL}/checkout/preferences`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${MERCADOPAGO_ACCESS_TOKEN}`,
      },
      body: JSON.stringify(preference),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`Erro ao criar preferência: ${errorData.message || response.statusText}`);
    }

    const data = await response.json();
    
    return {
      id: data.id,
      initPoint: data.init_point,
      sandboxInitPoint: data.sandbox_init_point,
    };
  } catch (error: any) {
    console.error('Erro ao criar preferência de pagamento:', error);
    throw new Error(`Falha ao criar preferência de pagamento: ${error.message}`);
  }
}


export async function openMercadoPagoCheckout(preferenceId: string, useSandbox: boolean = false): Promise<void> {
  const checkoutUrl = useSandbox
    ? `https://sandbox.mercadopago.com.br/checkout/v1/redirect?pref_id=${preferenceId}`
    : `${MERCADOPAGO_CHECKOUT_URL}${preferenceId}`;

  const canOpen = await Linking.canOpenURL(checkoutUrl);
  
  if (!canOpen) {
    throw new Error('Não foi possível abrir o checkout do Mercado Pago');
  }

  await Linking.openURL(checkoutUrl);
}


export async function checkPaymentStatus(paymentId: string): Promise<PaymentStatus> {
  if (!MERCADOPAGO_ACCESS_TOKEN) {
    throw new Error('Token de acesso do Mercado Pago não configurado');
  }

  try {
    const response = await fetch(`${MERCADOPAGO_API_URL}/v1/payments/${paymentId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${MERCADOPAGO_ACCESS_TOKEN}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Erro ao verificar pagamento: ${response.statusText}`);
    }

    const data = await response.json();
    
    // Mapear status do Mercado Pago para nosso enum
    const statusMap: Record<string, PaymentStatus> = {
      'pending': 'pending',
      'approved': 'approved',
      'rejected': 'rejected',
      'cancelled': 'cancelled',
      'refunded': 'refunded',
    };

    return statusMap[data.status] || 'pending';
  } catch (error: any) {
    console.error('Erro ao verificar status do pagamento:', error);
    throw new Error(`Falha ao verificar status do pagamento: ${error.message}`);
  }
}

/**
 * Cria uma nova assinatura no Firestore
 */
export async function createSubscription(
  userId: string,
  planId: 'basic' | 'impulsionar' | 'comercial',
  period: PaymentPeriod,
  price: number,
  paymentId?: string
): Promise<string> {
  const subscriptionRef = doc(collection(db, COLLECTION_NAME));
  
  const now = new Date();
  const endDate = new Date(now);
  
  if (period === 'monthly') {
    endDate.setMonth(endDate.getMonth() + 1);
  } else {
    endDate.setFullYear(endDate.getFullYear() + 1);
  }

  const subscriptionData: any = {
    userId,
    planId,
    period,
    price,
    paymentStatus: 'pending',
    startDate: serverTimestamp(),
    endDate: Timestamp.fromDate(endDate),
    isActive: false, 
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  // Só incluir paymentId se tiver valor
  if (paymentId) {
    subscriptionData.paymentId = paymentId;
  }

  await setDoc(subscriptionRef, subscriptionData);

  return subscriptionRef.id;
}

/**
 * Atualiza o status de uma assinatura
 */
export async function updateSubscriptionStatus(
  subscriptionId: string,
  paymentStatus: PaymentStatus,
  paymentId?: string
): Promise<void> {
  const subscriptionRef = doc(db, COLLECTION_NAME, subscriptionId);
  
  const updateData: any = {
    paymentStatus,
    updatedAt: serverTimestamp(),
  };

  if (paymentId) {
    updateData.paymentId = paymentId;
  }

  // Se o pagamento foi aprovado, ativar a assinatura
  if (paymentStatus === 'approved') {
    updateData.isActive = true;
  }

  await updateDoc(subscriptionRef, updateData);
}

/**
 * Busca assinaturas ativas de um usuário
 */
export async function getActiveSubscriptions(userId: string): Promise<Subscription[]> {
  const q = query(
    collection(db, COLLECTION_NAME),
    where('userId', '==', userId),
    where('isActive', '==', true)
  );

  const querySnapshot = await getDocs(q);
  
  return querySnapshot.docs.map(doc => {
    const data = doc.data();
    return {
      id: doc.id,
      userId: data.userId,
      planId: data.planId,
      period: data.period,
      price: data.price,
      paymentId: data.paymentId,
      paymentStatus: data.paymentStatus,
      paymentMethod: data.paymentMethod,
      startDate: data.startDate?.toDate() || new Date(),
      endDate: data.endDate?.toDate() || new Date(),
      isActive: data.isActive,
      createdAt: data.createdAt?.toDate() || new Date(),
      updatedAt: data.updatedAt?.toDate() || new Date(),
    };
  });
}

/**
 * Busca uma assinatura pelo ID
 */
export async function getSubscriptionById(subscriptionId: string): Promise<Subscription | null> {
  const subscriptionRef = doc(db, COLLECTION_NAME, subscriptionId);
  const subscriptionSnap = await getDoc(subscriptionRef);

  if (!subscriptionSnap.exists()) {
    return null;
  }

  const data = subscriptionSnap.data();
  return {
    id: subscriptionSnap.id,
    userId: data.userId,
    planId: data.planId,
    period: data.period,
    price: data.price,
    paymentId: data.paymentId,
    paymentStatus: data.paymentStatus,
    paymentMethod: data.paymentMethod,
    startDate: data.startDate?.toDate() || new Date(),
    endDate: data.endDate?.toDate() || new Date(),
    isActive: data.isActive,
    createdAt: data.createdAt?.toDate() || new Date(),
    updatedAt: data.updatedAt?.toDate() || new Date(),
  };
}

/**
 * Processa pagamento aprovado: atualiza assinatura e role do usuário
 * Esta função deve ser chamada pelo webhook quando um pagamento é aprovado
 */
export async function processApprovedPayment(
  subscriptionId: string,
  paymentId: string,
  paymentMethod?: string
): Promise<void> {
  // Importar userService dinamicamente para evitar dependência circular
  const { updateUser } = await import('./userService');

  // Buscar a assinatura
  const subscription = await getSubscriptionById(subscriptionId);
  if (!subscription) {
    throw new Error(`Assinatura ${subscriptionId} não encontrada`);
  }

  // Mapear planId para UserRole
  const roleMap: Record<string, UserRole> = {
    basic: 'basico',
    impulsionar: 'impulsionar',
    comercial: 'comercial',
  };

  const newRole = roleMap[subscription.planId];
  if (!newRole) {
    throw new Error(`Plano ${subscription.planId} não mapeado para role`);
  }

  // Atualizar assinatura
  const updateData: any = {
    paymentStatus: 'approved',
    paymentId,
    isActive: true,
    updatedAt: serverTimestamp(),
  };

  if (paymentMethod) {
    updateData.paymentMethod = paymentMethod;
  }

  const subscriptionRef = doc(db, COLLECTION_NAME, subscriptionId);
  await updateDoc(subscriptionRef, updateData);

  // Atualizar usuário: role e ativar
  await updateUser(subscription.userId, {
    role: newRole,
    isActive: true,
  });
}
