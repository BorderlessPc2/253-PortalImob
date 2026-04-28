import {
  collection,
  query,
  where,
  getDocs,
  orderBy,
  limit,
  Query,
} from 'firebase/firestore';
import { db } from '../../firebase';
import { Transaction } from '../types';

const COLLECTION_NAME = 'subscriptions';

/**
 * Busca o histórico de transações do usuário
 */
export async function getUserTransactions(userId: string, limitResults?: number): Promise<Transaction[]> {
  try {
    let q: Query;

    if (limitResults) {
      q = query(
        collection(db, COLLECTION_NAME),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(limitResults)
      );
    } else {
      q = query(
        collection(db, COLLECTION_NAME),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc')
      );
    }

    const querySnapshot = await getDocs(q);
    const transactions: Transaction[] = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      
      // Mapear dados da subscription para transaction
      const transaction: Transaction = {
        id: doc.id,
        userId: data.userId,
        subscriptionId: doc.id,
        planId: data.planId,
        period: data.period,
        amount: data.price,
        paymentMethod: data.paymentMethod,
        status: data.paymentStatus,
        description: `Plano ${data.planId} - ${data.period === 'monthly' ? 'Mensal' : 'Anual'}`,
        paymentId: data.paymentId,
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt),
        updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : undefined,
      };

      transactions.push(transaction);
    });

    return transactions;
  } catch (error: any) {
    console.error('Erro ao buscar transações:', error);
    throw new Error(`Falha ao buscar histórico de transações: ${error.message}`);
  }
}

/**
 * Busca transações por período (últimos X dias)
 */
export async function getRecentTransactions(userId: string, daysBack: number = 30): Promise<Transaction[]> {
  try {
    const dateFrom = new Date();
    dateFrom.setDate(dateFrom.getDate() - daysBack);

    const q = query(
      collection(db, COLLECTION_NAME),
      where('userId', '==', userId),
      where('createdAt', '>=', dateFrom),
      orderBy('createdAt', 'desc')
    );

    const querySnapshot = await getDocs(q);
    const transactions: Transaction[] = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      
      const transaction: Transaction = {
        id: doc.id,
        userId: data.userId,
        subscriptionId: doc.id,
        planId: data.planId,
        period: data.period,
        amount: data.price,
        paymentMethod: data.paymentMethod,
        status: data.paymentStatus,
        description: `Plano ${data.planId} - ${data.period === 'monthly' ? 'Mensal' : 'Anual'}`,
        paymentId: data.paymentId,
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt),
        updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : undefined,
      };

      transactions.push(transaction);
    });

    return transactions;
  } catch (error: any) {
    console.error('Erro ao buscar transações recentes:', error);
    throw new Error(`Falha ao buscar transações recentes: ${error.message}`);
  }
}

/**
 * Busca transações por status
 */
export async function getTransactionsByStatus(
  userId: string,
  status: 'pending' | 'approved' | 'rejected' | 'cancelled' | 'refunded'
): Promise<Transaction[]> {
  try {
    const q = query(
      collection(db, COLLECTION_NAME),
      where('userId', '==', userId),
      where('paymentStatus', '==', status),
      orderBy('createdAt', 'desc')
    );

    const querySnapshot = await getDocs(q);
    const transactions: Transaction[] = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      
      const transaction: Transaction = {
        id: doc.id,
        userId: data.userId,
        subscriptionId: doc.id,
        planId: data.planId,
        period: data.period,
        amount: data.price,
        paymentMethod: data.paymentMethod,
        status: data.paymentStatus,
        description: `Plano ${data.planId} - ${data.period === 'monthly' ? 'Mensal' : 'Anual'}`,
        paymentId: data.paymentId,
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt),
        updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : undefined,
      };

      transactions.push(transaction);
    });

    return transactions;
  } catch (error: any) {
    console.error('Erro ao buscar transações por status:', error);
    throw new Error(`Falha ao buscar transações: ${error.message}`);
  }
}

/**
 * Formata o valor para exibição em BRL
 */
export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value / 100);
}

/**
 * Formata a data para exibição
 */
export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('pt-BR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

/**
 * Retorna rótulo amigável para status
 */
export function getStatusLabel(status: string): string {
  const statusLabels: Record<string, string> = {
    pending: 'Pendente',
    approved: 'Aprovado',
    rejected: 'Rejeitado',
    cancelled: 'Cancelado',
    refunded: 'Reembolsado',
  };

  return statusLabels[status] || status;
}

/**
 * Retorna cor para status
 */
export function getStatusColor(status: string): string {
  const statusColors: Record<string, string> = {
    pending: '#FFA500',
    approved: '#4CAF50',
    rejected: '#F44336',
    cancelled: '#9E9E9E',
    refunded: '#2196F3',
  };

  return statusColors[status] || '#757575';
}
