import { useEffect } from 'react'
import { CheckCircle, Info, XCircle, X } from 'lucide-react'

export type ToastType = 'success' | 'status' | 'error'

export interface Toast {
  id: string
  message: string
  type: ToastType
}

interface ToastProps {
  toast: Toast
  onClose: (id: string) => void
}

export default function ToastComponent({ toast, onClose }: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose(toast.id)
    }, 5000) // Auto-close após 5 segundos

    return () => clearTimeout(timer)
  }, [toast.id, onClose])

  const getIcon = () => {
    switch (toast.type) {
      case 'success':
        return <CheckCircle size={20} />
      case 'status':
        return <Info size={20} />
      case 'error':
        return <XCircle size={20} />
      default:
        return <Info size={20} />
    }
  }

  const getToastClass = () => {
    switch (toast.type) {
      case 'success':
        return 'toast-success'
      case 'status':
        return 'toast-status'
      case 'error':
        return 'toast-error'
      default:
        return 'toast-status'
    }
  }

  return (
    <div className={`toast ${getToastClass()}`}>
      <div className="toast-icon">{getIcon()}</div>
      <div className="toast-message">{toast.message}</div>
      <button className="toast-close" onClick={() => onClose(toast.id)}>
        <X size={16} />
      </button>
    </div>
  )
}

