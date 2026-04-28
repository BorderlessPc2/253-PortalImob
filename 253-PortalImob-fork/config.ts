/**
 * Configuração de ambiente e endpoints
 */

export const IS_DEV = __DEV__; // __DEV__ é detectado automaticamente pelo Expo/React Native
export const IS_WEB = false; // React Native não é web

/**
 * URLs dos emuladores e serviços
 */
export const EMULATOR_HOST = 'localhost';
export const EMULATOR_FUNCTIONS_PORT = 5001;
export const EMULATOR_AUTH_PORT = 9099;
export const EMULATOR_FIRESTORE_PORT = 8080;

// Se está em desenvolvimento, conecta ao emulador local
// Se está em produção, usa as URLs da nuvem
export const FIREBASE_FUNCTIONS_URL = IS_DEV
  ? `http://${process.env.EXPO_PUBLIC_EMULATOR_HOST || 'localhost'}:${EMULATOR_FUNCTIONS_PORT}`
  : 'https://us-central1-acessimob-78039.cloudfunctions.net';

export const FIREBASE_AUTH_EMULATOR_URL = IS_DEV
  ? `http://${process.env.EXPO_PUBLIC_EMULATOR_HOST || 'localhost'}:${EMULATOR_AUTH_PORT}`
  : undefined;

export const FIREBASE_FIRESTORE_EMULATOR_HOST = IS_DEV
  ? `${process.env.EXPO_PUBLIC_EMULATOR_HOST || 'localhost'}:${EMULATOR_FIRESTORE_PORT}`
  : undefined;

console.log('[CONFIG] Environment:', {
  IS_DEV,
  FIREBASE_FUNCTIONS_URL,
  FIREBASE_AUTH_EMULATOR_URL,
  FIREBASE_FIRESTORE_EMULATOR_HOST,
});
