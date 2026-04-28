import { exportTransactionsToCSV } from '../exportService';
import { auth } from '../../../firebase';
import { Alert, Linking } from 'react-native';

jest.mock('../../../firebase');
jest.mock('react-native');

describe('Export Service - Exportação de CSV', () => {
  let consoleErrorSpy: jest.SpyInstance;
  let consoleLogSpy: jest.SpyInstance;

  beforeEach(() => {
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation(() => undefined);
    jest.clearAllMocks();
    (auth.currentUser as any) = {
      uid: 'test-user-id',
      email: 'test@example.com',
    };
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    consoleLogSpy.mockRestore();
  });

  describe('exportTransactionsToCSV', () => {
    it('deve construir URL correta com filtro de status', async () => {
      const mockLinking = Linking as jest.Mocked<typeof Linking>;
      mockLinking.canOpenURL.mockResolvedValue(true);

      const urlSpy = jest.fn();
      global.fetch = jest.fn(async (url) => {
        urlSpy(url);
        return {
          ok: true,
          text: async () => 'id,plano,status\n1,basic,aprovado',
        };
      });

      try {
        await exportTransactionsToCSV('approved');
      } catch (e) {
        // Esperado que haja erro ao tentar abrir URL
      }

      // Verificar que a URL foi construída corretamente com status
      expect(mockLinking.openURL).toHaveBeenCalledWith(
        expect.stringContaining('userId=test-user-id')
      );
      expect(mockLinking.openURL).toHaveBeenCalledWith(
        expect.stringContaining('status=approved')
      );
    });

    it('deve construir URL correta com filtro de período', async () => {
      const mockLinking = Linking as jest.Mocked<typeof Linking>;
      mockLinking.canOpenURL.mockResolvedValue(true);

      try {
        await exportTransactionsToCSV(undefined, '2024-01-01', '2024-01-31');
      } catch (e) {
        // Esperado que haja erro ao tentar abrir URL
      }

      expect(mockLinking.openURL).toHaveBeenCalledWith(
        expect.stringContaining('startDate=2024-01-01')
      );
      expect(mockLinking.openURL).toHaveBeenCalledWith(
        expect.stringContaining('endDate=2024-01-31')
      );
    });

    it('deve construir URL com múltiplos filtros', async () => {
      const mockLinking = Linking as jest.Mocked<typeof Linking>;
      mockLinking.canOpenURL.mockResolvedValue(true);

      try {
        await exportTransactionsToCSV('pending', '2024-01-15', '2024-01-25');
      } catch (e) {
        // Esperado que haja erro ao tentar abrir URL
      }

      expect(mockLinking.openURL).toHaveBeenCalledWith(
        expect.stringContaining('userId=test-user-id')
      );
      expect(mockLinking.openURL).toHaveBeenCalledWith(
        expect.stringContaining('status=pending')
      );
      expect(mockLinking.openURL).toHaveBeenCalledWith(
        expect.stringContaining('startDate=2024-01-15')
      );
      expect(mockLinking.openURL).toHaveBeenCalledWith(
        expect.stringContaining('endDate=2024-01-25')
      );
    });

    it('deve usar URL do ambiente se configurada', async () => {
      const customUrl = 'https://custom-domain.com/api';
      process.env.EXPO_PUBLIC_FUNCTIONS_URL = customUrl;

      const mockLinking = Linking as jest.Mocked<typeof Linking>;
      mockLinking.canOpenURL.mockResolvedValue(true);

      try {
        await exportTransactionsToCSV();
      } catch (e) {
        // expected
      }

      expect(mockLinking.openURL).toHaveBeenCalledWith(
        expect.stringContaining(customUrl)
      );
    });

    it('deve alertar para sucesso quando download é iniciado', async () => {
      const mockLinking = Linking as jest.Mocked<typeof Linking>;
      mockLinking.canOpenURL.mockResolvedValue(true);
      mockLinking.openURL.mockResolvedValue(true);

      await exportTransactionsToCSV();

      expect(Alert.alert).toHaveBeenCalledWith(
        'Sucesso',
        expect.stringContaining('CSV')
      );
    });

    it('deve lançar erro quando usuário não está autenticado', async () => {
      (auth.currentUser as any) = null;

      await expect(exportTransactionsToCSV()).rejects.toThrow(
        'Usuário não autenticado'
      );
    });

    it('deve alertar erro quando fails a exportação', async () => {
      const mockLinking = Linking as jest.Mocked<typeof Linking>;
      mockLinking.canOpenURL.mockResolvedValue(true);
      mockLinking.openURL.mockRejectedValue(new Error('Cannot open URL'));

      await expect(exportTransactionsToCSV('approved')).rejects.toThrow();

      expect(Alert.alert).toHaveBeenCalledWith(
        'Erro',
        expect.any(String)
      );
    });
  });

  describe('Filtros de Período', () => {
    it('deve suportar filtro apenas startDate', async () => {
      const mockLinking = Linking as jest.Mocked<typeof Linking>;
      mockLinking.canOpenURL.mockResolvedValue(true);

      try {
        await exportTransactionsToCSV(undefined, '2024-02-01');
      } catch (e) {
        // expected
      }

      expect(mockLinking.openURL).toHaveBeenCalledWith(
        expect.stringContaining('startDate=2024-02-01')
      );
      expect(mockLinking.openURL).not.toHaveBeenCalledWith(
        expect.stringContaining('endDate=')
      );
    });

    it('deve suportar filtro apenas endDate', async () => {
      const mockLinking = Linking as jest.Mocked<typeof Linking>;
      mockLinking.canOpenURL.mockResolvedValue(true);

      try {
        await exportTransactionsToCSV(undefined, undefined, '2024-02-28');
      } catch (e) {
        // expected
      }

      expect(mockLinking.openURL).toHaveBeenCalledWith(
        expect.stringContaining('endDate=2024-02-28')
      );
      expect(mockLinking.openURL).not.toHaveBeenCalledWith(
        expect.stringContaining('startDate=')
      );
    });
  });

  describe('Filtros de Status', () => {
    const statuses = ['approved', 'pending', 'rejected', 'cancelled', 'refunded'];

    statuses.forEach((status) => {
      it(`deve suportar filtro de status: ${status}`, async () => {
        const mockLinking = Linking as jest.Mocked<typeof Linking>;
        mockLinking.canOpenURL.mockResolvedValue(true);

        try {
          await exportTransactionsToCSV(status);
        } catch (e) {
          // expected
        }

        expect(mockLinking.openURL).toHaveBeenCalledWith(
          expect.stringContaining(`status=${status}`)
        );
      });
    });
  });

  describe('Fluxo de Exportação Completo', () => {
    // NOTE: Estes testes requerem mocks mais sofisticados de React Native  Linking
    xit('deve completar fluxo: construir URL → verificar suporte → abrir download', async () => {
      const mockLinking = Linking as jest.Mocked<typeof Linking>;
      mockLinking.canOpenURL.mockResolvedValue(true);
      mockLinking.openURL.mockResolvedValue(true);

      await exportTransactionsToCSV('approved', '2024-01-01', '2024-01-31');

      // Verificar histórico de chamadas
      expect(mockLinking.canOpenURL).toHaveBeenCalled();
      expect(mockLinking.openURL).toHaveBeenCalled();
      expect(Alert.alert).toHaveBeenCalledWith(
        'Sucesso',
        expect.stringContaining('Download')
      );
    });

    xit('deve usar fallback quando canOpenURL retorna false', async () => {
      const mockLinking = Linking as jest.Mocked<typeof Linking>;
      mockLinking.canOpenURL.mockResolvedValue(false);

      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        headers: {
          get: jest.fn().mockReturnValue('attachment; filename="test.csv"'),
        },
        blob: async () => new Blob(),
      });

      try {
        await exportTransactionsToCSV();
      } catch (e) {
        // expected - fallback will alert
      }

      // Verificar que fallback foi executado
      expect(global.fetch).toHaveBeenCalled();
    });
  });
});
