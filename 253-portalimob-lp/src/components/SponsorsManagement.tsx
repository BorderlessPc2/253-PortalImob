import { useState, useEffect } from 'react'
import { Store, Plus, Edit, Trash2, ExternalLink, Image as ImageIcon } from 'lucide-react'
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, query, orderBy } from 'firebase/firestore'
import { db } from '../../firebase'
import { useToast } from '../contexts/ToastContext'
import SponsorModal, { type Sponsor } from './SponsorModal'

export default function SponsorsManagement() {
  const { showSuccess, showError, showStatus } = useToast()
  const [sponsors, setSponsors] = useState<Sponsor[]>([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingSponsor, setEditingSponsor] = useState<Sponsor | null>(null)

  useEffect(() => {
    loadSponsors()
  }, [])

  const loadSponsors = async () => {
    try {
      setLoading(true)
      const sponsorsRef = collection(db, 'sponsors')
      const q = query(sponsorsRef, orderBy('order', 'asc'))
      const querySnapshot = await getDocs(q)
      
      const sponsorsData: Sponsor[] = []
      querySnapshot.forEach((doc) => {
        const data = doc.data()
        sponsorsData.push({
          id: doc.id,
          name: data.name || '',
          imageUrl: data.imageUrl || '',
          link: data.link || '',
          order: data.order || 0
        } as Sponsor)
      })
      
      // Se não houver patrocinadores, criar os padrão do app
      if (sponsorsData.length === 0) {
        showStatus('Criando patrocinadores padrão...')
        try {
          // Criar patrocinadores padrão que já existem no app
          // Usando 'local:' como prefixo para indicar que são imagens locais do app
          await addDoc(collection(db, 'sponsors'), {
            name: 'Atakarejo',
            imageUrl: 'local:atakarejo.png',
            link: 'https://www.atakarejo.com.br',
            order: 1
          })
          await addDoc(collection(db, 'sponsors'), {
            name: 'Econômico',
            imageUrl: 'local:economico.png',
            link: 'https://www.economico.com.br',
            order: 2
          })
          // Recarregar após criar
          const newQuerySnapshot = await getDocs(q)
          sponsorsData.length = 0 // Limpar array
          newQuerySnapshot.forEach((doc) => {
            const data = doc.data()
            sponsorsData.push({
              id: doc.id,
              name: data.name || '',
              imageUrl: data.imageUrl || '',
              link: data.link || '',
              order: data.order || 0
            } as Sponsor)
          })
          showSuccess('Patrocinadores padrão criados com sucesso!')
        } catch (createError) {
          console.error('Erro ao criar patrocinadores padrão:', createError)
          showError('Erro ao criar patrocinadores padrão. Você pode adicioná-los manualmente.')
        }
      }
      
      setSponsors(sponsorsData)
    } catch (error) {
      console.error('Erro ao carregar patrocinadores:', error)
      showError('Erro ao carregar patrocinadores. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  const handleAddSponsor = () => {
    setEditingSponsor(null)
    setIsModalOpen(true)
  }

  const handleEditSponsor = (sponsor: Sponsor) => {
    setEditingSponsor(sponsor)
    setIsModalOpen(true)
  }

  const handleDeleteSponsor = async (sponsorId: string) => {
    if (!confirm('Tem certeza que deseja excluir este patrocinador?')) {
      return
    }

    try {
      showStatus('Excluindo patrocinador...')
      await deleteDoc(doc(db, 'sponsors', sponsorId))
      showSuccess('Patrocinador excluído com sucesso!')
      loadSponsors()
    } catch (error) {
      console.error('Erro ao excluir patrocinador:', error)
      showError('Erro ao excluir patrocinador. Tente novamente.')
    }
  }

  const handleSaveSponsor = async (sponsorData: Omit<Sponsor, 'id'>) => {
    try {
      if (editingSponsor && editingSponsor.id) {
        const sponsorRef = doc(db, 'sponsors', editingSponsor.id)
        await updateDoc(sponsorRef, {
          name: sponsorData.name,
          imageUrl: sponsorData.imageUrl,
          link: sponsorData.link,
          order: sponsorData.order || 0
        })
        showSuccess('Patrocinador atualizado com sucesso!')
      } else {
        await addDoc(collection(db, 'sponsors'), sponsorData)
        showSuccess('Patrocinador criado com sucesso!')
      }
      loadSponsors()
    } catch (error) {
      console.error('Erro ao salvar patrocinador:', error)
      throw new Error('Erro ao salvar patrocinador. Tente novamente.')
    }
  }

  const totalSponsors = sponsors.length

  return (
    <div className="users-management-section">
      <div className="section-header">
        <h2 className="section-title">Gerenciamento de Patrocinadores - Acessus Shopping</h2>
        <button className="btn-primary" onClick={handleAddSponsor}>
          <Plus size={18} />
          <span>Adicionar Patrocinador</span>
        </button>
      </div>

      <div className="users-stats">
        <div className="user-stat-card">
          <Store size={24} className="stat-icon" />
          <div className="stat-content">
            <div className="stat-value">{totalSponsors}</div>
            <div className="stat-label">Total de Patrocinadores</div>
          </div>
        </div>
      </div>

      <div className="users-table-container">
        {loading ? (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <p>Carregando patrocinadores...</p>
          </div>
        ) : sponsors.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <p>Nenhum patrocinador cadastrado ainda.</p>
            <p style={{ color: '#6B7280', marginTop: '8px' }}>Clique em "Adicionar Patrocinador" para começar.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px', padding: '20px 0' }}>
            {sponsors.map((sponsor) => (
              <div 
                key={sponsor.id} 
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '12px',
                  padding: '20px',
                  border: '1px solid #E5E7EB',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                }}
              >
                <div style={{ marginBottom: '16px', textAlign: 'center' }}>
                  {sponsor.imageUrl ? (
                    <img 
                      src={sponsor.imageUrl} 
                      alt={sponsor.name}
                      style={{
                        maxWidth: '100%',
                        maxHeight: '120px',
                        objectFit: 'contain',
                        marginBottom: '12px'
                      }}
                      onError={(e) => {
                        e.currentTarget.style.display = 'none'
                      }}
                    />
                  ) : (
                    <div style={{ width: '100%', height: '120px', background: '#F3F4F6', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <ImageIcon size={48} color="#9CA3AF" />
                    </div>
                  )}
                </div>
                
                <div style={{ marginBottom: '12px' }}>
                  <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: '#1F2937', marginBottom: '8px' }}>
                    {sponsor.name}
                  </h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <ExternalLink size={14} color="#6B7280" />
                    <a 
                      href={sponsor.link} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      style={{ color: '#0c61b2', textDecoration: 'none', fontSize: '14px' }}
                    >
                      {sponsor.link.length > 40 ? `${sponsor.link.substring(0, 40)}...` : sponsor.link}
                    </a>
                  </div>
                  <div style={{ color: '#6B7280', fontSize: '12px' }}>
                    Ordem: {sponsor.order || 0}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
                  <button 
                    className="btn-action" 
                    onClick={() => handleEditSponsor(sponsor)}
                    style={{ flex: 1, padding: '8px' }}
                    title="Editar patrocinador"
                  >
                    <Edit size={16} />
                    <span style={{ marginLeft: '4px' }}>Editar</span>
                  </button>
                  <button 
                    className="btn-action danger" 
                    onClick={() => sponsor.id && handleDeleteSponsor(sponsor.id)}
                    style={{ flex: 1, padding: '8px' }}
                    title="Excluir patrocinador"
                  >
                    <Trash2 size={16} />
                    <span style={{ marginLeft: '4px' }}>Excluir</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <SponsorModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setEditingSponsor(null)
        }}
        onSave={handleSaveSponsor}
        editingSponsor={editingSponsor}
      />
    </div>
  )
}
