import { useState, useEffect, type FormEvent } from 'react'
import { X } from 'lucide-react'
import { useToast } from '../contexts/ToastContext'

export interface Sponsor {
  id?: string
  name: string
  imageUrl: string
  link: string
  order?: number
}

interface SponsorModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (sponsor: Omit<Sponsor, 'id'>) => Promise<void>
  editingSponsor?: Sponsor | null
}

export default function SponsorModal({ isOpen, onClose, onSave, editingSponsor }: SponsorModalProps) {
  const { showSuccess, showError } = useToast()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    imageUrl: '',
    link: '',
    order: 0
  })

  useEffect(() => {
    if (editingSponsor) {
      setFormData({
        name: editingSponsor.name,
        imageUrl: editingSponsor.imageUrl,
        link: editingSponsor.link,
        order: editingSponsor.order || 0
      })
    } else {
      resetForm()
    }
  }, [editingSponsor, isOpen])

  const resetForm = () => {
    setFormData({
      name: '',
      imageUrl: '',
      link: '',
      order: 0
    })
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      // Validar URL
      if (formData.imageUrl && !isValidUrl(formData.imageUrl)) {
        showError('Por favor, insira uma URL de imagem válida.')
        setLoading(false)
        return
      }

      if (formData.link && !isValidUrl(formData.link)) {
        showError('Por favor, insira uma URL de link válida.')
        setLoading(false)
        return
      }

      const sponsorData: Omit<Sponsor, 'id'> = {
        name: formData.name,
        imageUrl: formData.imageUrl,
        link: formData.link,
        order: formData.order || 0
      }

      await onSave(sponsorData)
      showSuccess(editingSponsor ? 'Patrocinador atualizado com sucesso!' : 'Patrocinador criado com sucesso!')
      resetForm()
      onClose()
    } catch (error: any) {
      showError(error.message || 'Erro ao salvar patrocinador. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  const isValidUrl = (url: string): boolean => {
    try {
      new URL(url)
      return true
    } catch {
      return url.startsWith('/') || url.startsWith('./')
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
              {editingSponsor ? 'Editar Patrocinador' : 'Adicionar Novo Patrocinador'}
            </h2>

            <div className="auth-form-group">
              <label htmlFor="sponsor-name">Nome do Patrocinador</label>
              <input
                type="text"
                id="sponsor-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Ex: Atakarejo"
                required
                disabled={loading}
              />
            </div>

            <div className="auth-form-group">
              <label htmlFor="sponsor-image">URL da Imagem</label>
              <input
                type="text"
                id="sponsor-image"
                value={formData.imageUrl}
                onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                placeholder="https://exemplo.com/imagem.png ou /assets/imagem.png"
                required
                disabled={loading}
              />
              {formData.imageUrl && (
                <div style={{ marginTop: '8px' }}>
                  <img 
                    src={formData.imageUrl} 
                    alt="Preview" 
                    style={{ 
                      maxWidth: '200px', 
                      maxHeight: '100px', 
                      objectFit: 'contain',
                      border: '1px solid #ddd',
                      borderRadius: '4px',
                      padding: '4px'
                    }}
                    onError={(e) => {
                      e.currentTarget.style.display = 'none'
                    }}
                  />
                </div>
              )}
            </div>

            <div className="auth-form-group">
              <label htmlFor="sponsor-link">Link de Direcionamento</label>
              <input
                type="text"
                id="sponsor-link"
                value={formData.link}
                onChange={(e) => setFormData({ ...formData, link: e.target.value })}
                placeholder="https://exemplo.com"
                required
                disabled={loading}
              />
              <small style={{ color: '#6B7280', marginTop: '4px', display: 'block' }}>
                URL para onde o usuário será redirecionado ao clicar no patrocinador
              </small>
            </div>

            <div className="auth-form-group">
              <label htmlFor="sponsor-order">Ordem de Exibição</label>
              <input
                type="number"
                id="sponsor-order"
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

            <button type="submit" className="auth-submit-button" disabled={loading}>
              {loading ? (editingSponsor ? 'Salvando...' : 'Criando...') : (editingSponsor ? 'Salvar Alterações' : 'Criar Patrocinador')}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
