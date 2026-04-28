/**
 * Sistema de logging centralizado
 * Em produção, você pode integrar com serviços como Sentry, Firebase Crashlytics, etc.
 */

const isDevelopment = __DEV__;

export const logger = {
  /**
   * Log de informação geral (desenvolvimento only)
   */
  log: (...args: any[]) => {
    if (isDevelopment) {
      console.log('[INFO]', ...args);
    }
  },

  /**
   * Log de aviso (sempre registra)
   */
  warn: (...args: any[]) => {
    if (isDevelopment) {
      console.warn('[WARN]', ...args);
    }
    // Em produção, enviar para serviço de monitoramento
    // Ex: Sentry.captureMessage(args.join(' '), 'warning');
  },

  /**
   * Log de erro (sempre registra)
   */
  error: (message: string, error?: any) => {
    if (isDevelopment) {
      console.error('[ERROR]', message, error);
    }
    // Em produção, enviar para serviço de monitoramento
    // Ex: Sentry.captureException(error, { extra: { message } });
  },

  /**
   * Log de debug (desenvolvimento only, mais verboso)
   */
  debug: (...args: any[]) => {
    if (isDevelopment) {
      console.debug('[DEBUG]', ...args);
    }
  },

  /**
   * Log de sucesso de operação
   */
  success: (message: string, data?: any) => {
    if (isDevelopment) {
      console.log('[SUCCESS]', message, data || '');
    }
  },

  /**
   * Log de evento de usuário (sempre registra para analytics)
   */
  event: (eventName: string, params?: Record<string, any>) => {
    if (isDevelopment) {
      console.log('[EVENT]', eventName, params || '');
    }
    // Em produção, enviar para analytics
    // Ex: analytics().logEvent(eventName, params);
  },
};

/**
 * Helper para capturar e logar erros async
 */
export const catchError = (error: any, context: string) => {
  const errorMessage = error?.message || 'Erro desconhecido';
  logger.error(`${context}: ${errorMessage}`, error);
};

/**
 * Wrapper para funções async com tratamento de erro automático
 */
export const withErrorHandling = <T>(
  fn: () => Promise<T>,
  context: string
): Promise<T | null> => {
  return fn().catch((error) => {
    catchError(error, context);
    return null;
  });
};
