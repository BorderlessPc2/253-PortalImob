import { auth } from '../../firebase';
import { Linking, Alert } from 'react-native';

/**
 * Exporta transações do usuário em CSV
 * @param status - Filtro opcional de status
 * @param startDate - Data inicial opcional (formato: YYYY-MM-DD)
 * @param endDate - Data final opcional (formato: YYYY-MM-DD)
 */
export async function exportTransactionsToCSV(
  status?: string,
  startDate?: string,
  endDate?: string
): Promise<void> {
  try {
    const currentUser = auth.currentUser;
    
    if (!currentUser) {
      throw new Error('Usuário não autenticado');
    }

    // Construir URL com parâmetros
    const baseUrl = process.env.EXPO_PUBLIC_FUNCTIONS_URL || 'https://us-central1-acessimob-78039.cloudfunctions.net';
    const params = new URLSearchParams({
      userId: currentUser.uid,
      ...(status && { status }),
      ...(startDate && { startDate }),
      ...(endDate && { endDate }),
    });

    const url = `${baseUrl}/exportTransactionsCSV?${params.toString()}`;

    console.log('[EXPORT] Iniciando exportação de transações');
    console.log('[EXPORT] URL:', url);

    // Tentar abrir a URL para download
    const canOpen = await Linking.canOpenURL(url);
    
    if (!canOpen) {
      // Fallback: tentar fazer fetch e salvar manualmente
      console.log('[EXPORT] Fallback para fetch');
      await fallbackFetchAndSave(url);
      return;
    }

    // Abrir URL no navegador/download
    await Linking.openURL(url);
    
    Alert.alert(
      'Sucesso',
      'Iniciando download do arquivo CSV. Verifique a pasta de downloads do seu dispositivo.'
    );
  } catch (error: any) {
    console.error('[EXPORT ERROR]', error);
    Alert.alert(
      'Erro',
      error.message || 'Não foi possível exportar as transações'
    );
    throw error;
  }
}

/**
 * Fallback para dispositivos que não conseguem abrir URL de download
 */
async function fallbackFetchAndSave(url: string): Promise<void> {
  try {
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`Erro HTTP: ${response.status}`);
    }

    const blob = await response.blob();
    const filename = extractFilenameFromResponse(response) || 'transacoes.csv';

    // Para React Native, precisaríamos usar: react-native-share, react-native-fs, etc
    // Por enquanto, alertar ao usuário
    Alert.alert(
      'Atenção',
      'Para salvar o arquivo CSV, use um dispositivo com suporte nativo ou configure as dependências de download.'
    );
  } catch (error: any) {
    throw new Error(`Falha ao fazer download: ${error.message}`);
  }
}

/**
 * Extrai filename do header Content-Disposition
 */
function extractFilenameFromResponse(response: Response): string | null {
  const contentDisposition = response.headers.get('content-disposition');
  
  if (!contentDisposition) {
    return null;
  }

  const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
  return filenameMatch ? filenameMatch[1] : null;
}
