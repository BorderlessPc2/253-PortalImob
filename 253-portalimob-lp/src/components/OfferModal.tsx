import { useState, useEffect, type FormEvent } from 'react'
import { X, Tag, Percent, Star, Zap } from 'lucide-react'
import { useToast } from '../contexts/ToastContext'

export interface Offer {
  id?: string
  title: string
  description: string
  badge: string
  icon: 'tag' | 'percent' | 'star' | 'zap'
  featured: boolean
  order: number
  active: boolean
}

interface OfferModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (offer: Omit<Offer, 'id'>) => Promise<void>
  editingOffer?: Offer | null
}

const iconOptions = [
  { value: 'tag', label: 'Tag', icon: Tag },
  { value: 'percent', label: 'Percentual', icon: Percent },
  { value: 'star', label: 'Estrela', icon: Star },
  { value: 'zap', label: 'Raio', icon: Zap },
]

export default function OfferModal({ isOpen, onClose, onSave, editingOffer }: OfferModalProps) {
  const { showSuccess, showError } = useToast()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    badge: '',
    icon: 'tag' as 'tag' | 'percent' | 'star' | 'zap',
    featured: false,
    order: 0,
    active: true
  })

  useEffect(() => {
    if (editingOffer) {
      setFormData({
        title: editingOffer.title,
        description: editingOffer.description,
        badge: editingOffer.badge,
        icon: editingOffer.icon,
        featured: editingOffer.featured || false,
        order: editingOffer.order || 0,
        active: editingOffer.active !== undefined ? editingOffer.active : true
      })
    } else {
      resetForm()
    }
  }, [editingOffer, isOpen])

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      badge: '',
      icon: 'tag',
      featured: false,
      order: 0,
      active: true
    })
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      if (!formData.title.trim()) {
        showError('Por favor, preencha o título da oferta.')
        setLoading(false)
        return
      }

      if (!formData.description.trim()) {
        showError('Por favor, preencha a descrição da oferta.')
        setLoading(false)
        return
      }

      if (!formData.badge.trim()) {
        showError('Por favor, preencha o badge da oferta.')
        setLoading(false)
        return
      }

      const offerData: Omit<Offer, 'id'> = {
        title: formData.title,
        description: formData.description,
        badge: formData.badge,
        icon: formData.icon,
        featured: formData.featured,
        order: formData.order || 0,
        active: formData.active
      }

      await onSave(offerData)
      showSuccess(editingOffer ? 'Oferta atualizada com sucesso!' : 'Oferta criada com sucesso!')
      resetForm()
      onClose()
    } catch (error: any) {
      showError(error.message || 'Erro ao salvar oferta. Tente novamente.')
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
      <div className="auth-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px' }}>
        <button className="auth-modal-close" onClick={handleClose}>
          <X size={24} />
        </button>

        <div className="auth-modal-content">
          <form onSubmit={handleSubmit} className="auth-form">
            <h2 className="auth-form-title">
              {editingOffer ? 'Editar Oferta' : 'Criar Nova Oferta'}
            </h2>

            <div className="auth-form-group">
              <label htmlFor="offer-title">Título da Oferta</label>
              <input
                type="text"
                id="offer-title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Ex: Primeiro mês grátis"
                required
                disabled={loading}
              />
            </div>

            <div className="auth-form-group">
              <label htmlFor="offer-description">Descrição</label>
              <textarea
                id="offer-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Descreva os benefícios da oferta..."
                required
                disabled={loading}
                rows={4}
                style={{
                  padding: '1rem',
                  border: '2px solid #e0e0e0',
                  borderRadius: '10px',
                  fontSize: '1rem',
                  fontFamily: 'inherit',
                  resize: 'vertical',
                  transition: 'all 0.3s ease'
                }}
              />
            </div>

            <div className="auth-form-group">
              <label htmlFor="offer-badge">Badge (Texto do rótulo)</label>
              <input
                type="text"
                id="offer-badge"
                value={formData.badge}
                onChange={(e) => setFormData({ ...formData, badge: e.target.value })}
                placeholder="Ex: Novo, Popular, Destaque, Limitado"
                required
                disabled={loading}
              />
              <small style={{ color: '#6B7280', marginTop: '4px', display: 'block' }}>
                Texto que aparece no badge da oferta (canto superior direito)
              </small>
            </div>

            <div className="auth-form-group">
              <label htmlFor="offer-icon">Ícone</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', marginTop: '8px' }}>
                {iconOptions.map((option) => {
                  const Icon = option.icon
                  const isSelected = formData.icon === option.value
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setFormData({ ...formData, icon: option.value as any })}
                      disabled={loading}
                      style={{
                        padding: '16px',
                        border: `2px solid ${isSelected ? '#4B83FF' : '#e0e0e0'}`,
                        borderRadius: '10px',
                        background: isSelected ? '#eff6ff' : '#ffffff',
                        cursor: loading ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '8px',
                        transition: 'all 0.3s ease'
                      }}
                    >
                      <Icon size={32} color={isSelected ? '#4B83FF' : '#6B7280'} />
                      <span style={{ fontSize: '0.9rem', fontWeight: isSelected ? 600 : 400, color: isSelected ? '#4B83FF' : '#6B7280' }}>
                        {option.label}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="auth-form-group">
              <label htmlFor="offer-order">Ordem de Exibição</label>
              <input
                type="number"
                id="offer-order"
                value={formData.order}
                onChange={(e) => setFormData({ ...formData, order: parseInt(e.target.value) || 0 })}
                placeholder="0"
                min="0"
                disabled={loading}
              />
              <small style={{ color: '#6B7280', marginTop: '4px', display: 'block' }}>
                Número para ordenar a exibição (menor número aparece primeiro)
              </small>
            </div>

            <div className="auth-form-group" style={{ display: 'flex', flexDirection: 'row', gap: '20px', alignItems: 'center' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', margin: 0 }}>
                <input
                  type="checkbox"
                  checked={formData.featured}
                  onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                  disabled={loading}
                  style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                />
                <span>Oferta em Destaque (Mais Popular)</span>
              </label>
            </div>

            <div className="auth-form-group" style={{ display: 'flex', flexDirection: 'row', gap: '20px', alignItems: 'center' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', margin: 0 }}>
                <input
                  type="checkbox"
                  checked={formData.active}
                  onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                  disabled={loading}
                  style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                />
                <span>Oferta Ativa (visível na landing page)</span>
              </label>
            </div>

            <button type="submit" className="auth-submit-button" disabled={loading}>
              {loading ? (editingOffer ? 'Salvando...' : 'Criando...') : (editingOffer ? 'Salvar Alterações' : 'Criar Oferta')}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
