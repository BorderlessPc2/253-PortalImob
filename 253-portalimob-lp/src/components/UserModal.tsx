import { useState, useEffect, type FormEvent } from 'react'
import { X, ChevronDown, User, Building2, CheckCircle, XCircle } from 'lucide-react'
import { useToast } from '../contexts/ToastContext'

export interface User {
  id?: string
  name: string
  email: string
  type: 'anunciante' | 'cliente'
  status: 'active' | 'inactive'
  signupDate: string
  lastLogin: string
}

interface UserModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (user: Omit<User, 'id'>) => Promise<void>
  editingUser?: User | null
}

export default function UserModal({ isOpen, onClose, onSave, editingUser }: UserModalProps) {
  const { showSuccess, showError } = useToast()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    type: 'anunciante' as 'anunciante' | 'cliente',
    status: 'active' as 'active' | 'inactive'
  })

  useEffect(() => {
    if (editingUser) {
      setFormData({
        name: editingUser.name,
        email: editingUser.email,
        type: editingUser.type,
        status: editingUser.status
      })
    } else {
      resetForm()
    }
  }, [editingUser, isOpen])

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      type: 'anunciante',
      status: 'active'
    })
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const today = new Date().toLocaleDateString('pt-BR')
      const userData: Omit<User, 'id'> = {
        name: formData.name,
        email: formData.email,
        type: formData.type,
        status: formData.status,
        signupDate: editingUser ? editingUser.signupDate : today,
        lastLogin: editingUser ? editingUser.lastLogin : 'Nunca'
      }

      await onSave(userData)
      showSuccess(editingUser ? 'Usuário atualizado com sucesso!' : 'Usuário criado com sucesso!')
      resetForm()
      onClose()
    } catch (error: any) {
      showError(error.message || 'Erro ao salvar usuário. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    resetForm()
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="auth-modal-overlay" onClick={handleClose}>
      <div className="auth-modal" onClick={(e) => e.stopPropagation()}>
        <button className="auth-modal-close" onClick={handleClose}>
          <X size={24} />
        </button>

        <div className="auth-modal-content">
          <form onSubmit={handleSubmit} className="auth-form">
            <h2 className="auth-form-title">
              {editingUser ? 'Editar Usuário' : 'Adicionar Novo Usuário'}
            </h2>

            <div className="auth-form-group">
              <label htmlFor="user-name">Nome</label>
              <input
                type="text"
                id="user-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Nome completo"
                required
                disabled={loading}
              />
            </div>

            <div className="auth-form-group">
              <label htmlFor="user-email">E-mail</label>
              <input
                type="email"
                id="user-email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="usuario@email.com"
                required
                disabled={loading}
              />
            </div>

            <div className="auth-form-group">
              <label htmlFor="user-type">Tipo</label>
              <div className="custom-select-wrapper">
                <select
                  id="user-type"
                  className="custom-select"
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as 'anunciante' | 'cliente' })}
                  required
                  disabled={loading}
                >
                  <option value="anunciante">Anunciante</option>
                  <option value="cliente">Cliente</option>
                </select>
                <div className="select-icon">
                  {formData.type === 'anunciante' ? (
                    <Building2 size={18} />
                  ) : (
                    <User size={18} />
                  )}
                </div>
                <ChevronDown size={18} className="select-chevron" />
              </div>
            </div>

            <div className="auth-form-group">
              <label htmlFor="user-status">Status</label>
              <div className="custom-select-wrapper">
                <select
                  id="user-status"
                  className="custom-select"
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as 'active' | 'inactive' })}
                  required
                  disabled={loading}
                >
                  <option value="active">Ativo</option>
                  <option value="inactive">Inativo</option>
                </select>
                <div className="select-icon">
                  {formData.status === 'active' ? (
                    <CheckCircle size={18} className="status-active" />
                  ) : (
                    <XCircle size={18} className="status-inactive" />
                  )}
                </div>
                <ChevronDown size={18} className="select-chevron" />
              </div>
            </div>

            <button type="submit" className="auth-submit-button" disabled={loading}>
              {loading ? (editingUser ? 'Salvando...' : 'Criando...') : (editingUser ? 'Salvar Alterações' : 'Criar Usuário')}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
