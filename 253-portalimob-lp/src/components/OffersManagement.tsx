import { useState, useEffect } from 'react'
import { Tag, Plus, Edit, Trash2, Percent, Star, Zap, Eye, EyeOff } from 'lucide-react'
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, query, orderBy } from 'firebase/firestore'
import { db } from '../../firebase'
import { useToast } from '../contexts/ToastContext'
import OfferModal, { type Offer } from './OfferModal'

const iconMap = {
  tag: Tag,
  percent: Percent,
  star: Star,
  zap: Zap
}

export default function OffersManagement() {
  const { showSuccess, showError, showStatus } = useToast()
  const [offers, setOffers] = useState<Offer[]>([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingOffer, setEditingOffer] = useState<Offer | null>(null)

  useEffect(() => {
    loadOffers()
  }, [])

  const loadOffers = async () => {
    try {
      setLoading(true)
      const offersRef = collection(db, 'offers')
      const q = query(offersRef, orderBy('order', 'asc'))
      const querySnapshot = await getDocs(q)
      
      const offersData: Offer[] = []
      querySnapshot.forEach((doc) => {
        const data = doc.data()
        offersData.push({
          id: doc.id,
          title: data.title || '',
          description: data.description || '',
          badge: data.badge || '',
          icon: data.icon || 'tag',
          featured: data.featured || false,
          order: data.order || 0,
          active: data.active !== undefined ? data.active : true
        } as Offer)
      })
      
      setOffers(offersData)
    } catch (error) {
      console.error('Erro ao carregar ofertas:', error)
      showError('Erro ao carregar ofertas. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  const handleAddOffer = () => {
    setEditingOffer(null)
    setIsModalOpen(true)
  }

  const handleEditOffer = (offer: Offer) => {
    setEditingOffer(offer)
    setIsModalOpen(true)
  }

  const handleDeleteOffer = async (offerId: string) => {
    if (!confirm('Tem certeza que deseja excluir esta oferta?')) {
      return
    }

    try {
      showStatus('Excluindo oferta...')
      await deleteDoc(doc(db, 'offers', offerId))
      showSuccess('Oferta excluída com sucesso!')
      loadOffers()
    } catch (error) {
      console.error('Erro ao excluir oferta:', error)
      showError('Erro ao excluir oferta. Tente novamente.')
    }
  }

  const handleToggleActive = async (offer: Offer) => {
    if (!offer.id) return

    try {
      showStatus(offer.active ? 'Desativando oferta...' : 'Ativando oferta...')
      const offerRef = doc(db, 'offers', offer.id)
      await updateDoc(offerRef, {
        active: !offer.active
      })
      showSuccess(`Oferta ${offer.active ? 'desativada' : 'ativada'} com sucesso!`)
      loadOffers()
    } catch (error) {
      console.error('Erro ao alterar status da oferta:', error)
      showError('Erro ao alterar status da oferta. Tente novamente.')
    }
  }

  const handleSaveOffer = async (offerData: Omit<Offer, 'id'>) => {
    try {
      if (editingOffer && editingOffer.id) {
        const offerRef = doc(db, 'offers', editingOffer.id)
        await updateDoc(offerRef, {
          title: offerData.title,
          description: offerData.description,
          badge: offerData.badge,
          icon: offerData.icon,
          featured: offerData.featured,
          order: offerData.order || 0,
          active: offerData.active
        })
        showSuccess('Oferta atualizada com sucesso!')
      } else {
        await addDoc(collection(db, 'offers'), offerData)
        showSuccess('Oferta criada com sucesso!')
      }
      loadOffers()
    } catch (error) {
      console.error('Erro ao salvar oferta:', error)
      throw new Error('Erro ao salvar oferta. Tente novamente.')
    }
  }

  const activeOffers = offers.filter(o => o.active).length
  const totalOffers = offers.length

  return (
    <div className="users-management-section">
      <div className="section-header">
        <h2 className="section-title">Gerenciamento de Ofertas</h2>
        <button className="btn-primary" onClick={handleAddOffer}>
          <Plus size={18} />
          <span>Adicionar Oferta</span>
        </button>
      </div>

      <div className="users-stats">
        <div className="user-stat-card">
          <Tag size={24} className="stat-icon" />
          <div className="stat-content">
            <div className="stat-value">{totalOffers}</div>
            <div className="stat-label">Total de Ofertas</div>
          </div>
        </div>
        <div className="user-stat-card">
          <Eye size={24} className="stat-icon" />
          <div className="stat-content">
            <div className="stat-value">{activeOffers}</div>
            <div className="stat-label">Ofertas Ativas</div>
          </div>
        </div>
      </div>

      <div className="users-table-container">
        {loading ? (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <p>Carregando ofertas...</p>
          </div>
        ) : offers.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <p>Nenhuma oferta cadastrada ainda.</p>
            <p style={{ color: '#6B7280', marginTop: '8px' }}>Clique em "Adicionar Oferta" para começar.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px', padding: '20px 0' }}>
            {offers.map((offer) => {
              const IconComponent = iconMap[offer.icon] || Tag
              return (
                <div 
                  key={offer.id} 
                  style={{
                    backgroundColor: offer.featured ? 'rgba(175, 236, 45, 0.05)' : '#FFFFFF',
                    borderRadius: '12px',
                    padding: '20px',
                    border: `2px solid ${offer.featured ? '#AFEC2D' : offer.active ? '#4B83FF' : '#E5E7EB'}`,
                    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                    opacity: offer.active ? 1 : 0.7,
                    position: 'relative'
                  }}
                >
                  {offer.featured && (
                    <div style={{
                      position: 'absolute',
                      top: '12px',
                      right: '12px',
                      background: '#AFEC2D',
                      color: '#1a1a1a',
                      padding: '4px 12px',
                      borderRadius: '20px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      textTransform: 'uppercase'
                    }}>
                      Destaque
                    </div>
                  )}

                  <div style={{ marginBottom: '16px', textAlign: 'center' }}>
                    <div style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '80px',
                      height: '80px',
                      borderRadius: '12px',
                      background: offer.active ? '#eff6ff' : '#f3f4f6',
                      color: offer.active ? '#4B83FF' : '#9CA3AF',
                      marginBottom: '12px'
                    }}>
                      <IconComponent size={40} />
                    </div>
                  </div>
                  
                  <div style={{ marginBottom: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: '#1F2937', margin: 0 }}>
                        {offer.title}
                      </h3>
                      <div style={{
                        background: offer.active ? '#4B83FF' : '#9CA3AF',
                        color: '#FFFFFF',
                        padding: '4px 10px',
                        borderRadius: '12px',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        textTransform: 'uppercase'
                      }}>
                        {offer.badge}
                      </div>
                    </div>
                    <p style={{ color: '#6B7280', fontSize: '14px', lineHeight: '1.6', marginBottom: '8px' }}>
                      {offer.description}
                    </p>
                    <div style={{ color: '#6B7280', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span>Ordem: {offer.order || 0}</span>
                      <span>•</span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        {offer.active ? (
                          <>
                            <Eye size={14} />
                            Ativa
                          </>
                        ) : (
                          <>
                            <EyeOff size={14} />
                            Inativa
                          </>
                        )}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '8px', marginTop: '16px', flexWrap: 'wrap' }}>
                    <button 
                      className="btn-action" 
                      onClick={() => handleEditOffer(offer)}
                      style={{ flex: 1, minWidth: '100px', padding: '8px' }}
                      title="Editar oferta"
                    >
                      <Edit size={16} />
                      <span style={{ marginLeft: '4px' }}>Editar</span>
                    </button>
                    <button 
                      className="btn-action" 
                      onClick={() => handleToggleActive(offer)}
                      style={{ flex: 1, minWidth: '100px', padding: '8px' }}
                      title={offer.active ? 'Desativar oferta' : 'Ativar oferta'}
                    >
                      {offer.active ? <EyeOff size={16} /> : <Eye size={16} />}
                      <span style={{ marginLeft: '4px' }}>{offer.active ? 'Desativar' : 'Ativar'}</span>
                    </button>
                    <button 
                      className="btn-action danger" 
                      onClick={() => offer.id && handleDeleteOffer(offer.id)}
                      style={{ flex: 1, minWidth: '100px', padding: '8px' }}
                      title="Excluir oferta"
                    >
                      <Trash2 size={16} />
                      <span style={{ marginLeft: '4px' }}>Excluir</span>
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <OfferModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setEditingOffer(null)
        }}
        onSave={handleSaveOffer}
        editingOffer={editingOffer}
      />
    </div>
  )
}
