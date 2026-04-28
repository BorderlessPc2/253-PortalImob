import {
  getUserTransactions,
  getRecentTransactions,
  getTransactionsByStatus,
  formatCurrency,
  formatDate,
  getStatusLabel,
  getStatusColor,
} from '../transactionService';
import * as firebase from 'firebase/firestore';

jest.mock('../../../firebase');
jest.mock('firebase/firestore');

describe('Transaction Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('formatCurrency', () => {
    it('deve formatar valor em centavos para BRL', () => {
      const formatted = formatCurrency(4990);
      expect(formatted).toContain('49,90');
    });

    it('deve formatar zero corretamente', () => {
      const formatted = formatCurrency(0);
      expect(formatted).toContain('0,00');
    });

    it('deve formatar valores grandes corretamente', () => {
      const formatted = formatCurrency(251916);
      expect(formatted).toContain('2.519,16');
    });
  });

  describe('formatDate', () => {
    it('deve formatar data em padrão pt-BR', () => {
      const date = new Date('2024-01-15T10:30:00');
      const formatted = formatDate(date);
      // Verificar que contém dia/mês/ano
      expect(formatted).toMatch(/\d{2}\/\d{2}\/\d{4}/);
    });

    it('deve incluir hora na formatação', () => {
      const date = new Date('2024-01-15T14:30:00');
      const formatted = formatDate(date);
      // Verificar que contém hora:minuto
      expect(formatted).toMatch(/\d{2}:\d{2}/);
    });
  });

  describe('getStatusLabel', () => {
    it('deve retornar "Aprovado" para status "approved"', () => {
      expect(getStatusLabel('approved')).toBe('Aprovado');
    });

    it('deve retornar "Pendente" para status "pending"', () => {
      expect(getStatusLabel('pending')).toBe('Pendente');
    });

    it('deve retornar "Rejeitado" para status "rejected"', () => {
      expect(getStatusLabel('rejected')).toBe('Rejeitado');
    });

    it('deve retornar "Cancelado" para status "cancelled"', () => {
      expect(getStatusLabel('cancelled')).toBe('Cancelado');
    });

    it('deve retornar "Reembolsado" para status "refunded"', () => {
      expect(getStatusLabel('refunded')).toBe('Reembolsado');
    });

    it('deve retornar o status original se não encontrado', () => {
      expect(getStatusLabel('unknown')).toBe('unknown');
    });
  });

  describe('getStatusColor', () => {
    it('deve retornar cor verde para status approved', () => {
      const color = getStatusColor('approved');
      expect(color).toBeTruthy();
      expect(typeof color).toBe('string');
    });

    it('deve retornar cor diferente para cada status', () => {
      const approvedColor = getStatusColor('approved');
      const pendingColor = getStatusColor('pending');
      const rejectedColor = getStatusColor('rejected');

      expect(approvedColor).not.toBe(pendingColor);
      expect(pendingColor).not.toBe(rejectedColor);
      expect(approvedColor).not.toBe(rejectedColor);
    });
  });

  describe('getUserTransactions', () => {
    it('deve retornar transações do usuário', async () => {
      const mockDocs = [
        {
          id: 'trans_1',
          data: () => ({
            userId: 'user-123',
            planId: 'basic',
            period: 'monthly',
            price: 4990,
            paymentStatus: 'approved',
            createdAt: { toDate: () => new Date('2024-01-01') },
            paymentMethod: 'credit_card',
          }),
        },
      ];

      jest.spyOn(firebase, 'getDocs').mockResolvedValue({
        docs: mockDocs,
        forEach: (callback: any) => {
          mockDocs.forEach((doc: any) => callback(doc));
        },
      } as any);

      const transactions = await getUserTransactions('user-123');

      expect(transactions).toHaveLength(1);
      expect(transactions[0].planId).toBe('basic');
      expect(transactions[0].status).toBe('approved');
    });

    it('deve respeitar limite de resultados', async () => {
      jest.spyOn(firebase, 'getDocs').mockResolvedValue({
        docs: [],
        forEach: () => {},
      } as any);

      jest.spyOn(firebase, 'limit').mockReturnValue({} as any);

      await getUserTransactions('user-123', 10);

      expect(firebase.limit).toHaveBeenCalledWith(10);
    });

    it('deve retornar array vazio quando não há transações', async () => {
      jest.spyOn(firebase, 'getDocs').mockResolvedValue({
        docs: [],
        forEach: () => {},
      } as any);

      const transactions = await getUserTransactions('user-no-trans');

      expect(transactions).toHaveLength(0);
    });
  });

  describe('getRecentTransactions', () => {
    it('deve retornar transações dos últimos 30 dias por padrão', async () => {
      jest.spyOn(firebase, 'getDocs').mockResolvedValue({
        docs: [],
        forEach: () => {},
      } as any);

      await getRecentTransactions('user-123');

      expect(firebase.where).toHaveBeenCalledWith(
        'createdAt',
        '>=',
        expect.any(Date)
      );
    });

    it('deve suportar período customizado', async () => {
      jest.spyOn(firebase, 'getDocs').mockResolvedValue({
        docs: [],
        forEach: () => {},
      } as any);

      await getRecentTransactions('user-123', 7);

      expect(firebase.where).toHaveBeenCalledWith(
        'createdAt',
        '>=',
        expect.any(Date)
      );
    });
  });

  describe('getTransactionsByStatus', () => {
    it('deve retornar transações filtradas por status', async () => {
      const mockDocs = [
        {
          id: 'trans_1',
          data: () => ({
            userId: 'user-123',
            planId: 'basic',
            period: 'monthly',
            price: 4990,
            paymentStatus: 'approved',
            createdAt: { toDate: () => new Date() },
          }),
        },
      ];

      jest.spyOn(firebase, 'getDocs').mockResolvedValue({
        docs: mockDocs,
        forEach: (callback: any) => {
          mockDocs.forEach((doc: any) => callback(doc));
        },
      } as any);

      const transactions = await getTransactionsByStatus('user-123', 'approved');

      expect(transactions).toHaveLength(1);
      expect(transactions[0].status).toBe('approved');
    });

    it('deve suportar múltiplos status', async () => {
      jest.spyOn(firebase, 'getDocs').mockResolvedValue({
        docs: [],
        forEach: () => {},
      } as any);

      const statuses: Array<'pending' | 'approved' | 'rejected' | 'cancelled' | 'refunded'> = [
        'pending',
        'approved',
        'rejected',
        'cancelled',
        'refunded',
      ];

      for (const status of statuses) {
        jest.clearAllMocks();
        await getTransactionsByStatus('user-123', status);
        expect(firebase.where).toHaveBeenCalledWith(
          'paymentStatus',
          '==',
          status
        );
      }
    });
  });
});
