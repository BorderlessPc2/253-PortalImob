import { ToastType } from '../components/Toast';

// Este arquivo exporta funções helper para usar toasts
// As funções reais são gerenciadas pelo ToastContext
// Use o hook useToast() nos componentes React para acessar essas funções

export { useToast } from '../contexts/ToastContext';
export type { ToastType } from '../components/Toast';

