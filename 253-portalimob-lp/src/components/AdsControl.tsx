import { Megaphone, Eye, Edit, Trash2, CheckCircle, XCircle, Clock, Play, Pause, Save, X, AlertTriangle, RefreshCw } from 'lucide-react'
import { useState, useEffect } from 'react'
import { useToast } from '../contexts/ToastContext'
import { collection, getDocs, doc, updateDoc, deleteDoc, addDoc, Timestamp } from 'firebase/firestore'
import { db } from '../../firebase'

interface Ad {
  id: string
  title: string
  advertiser: string
  propertyType: string
  status: 'active' | 'pending' | 'paused' | 'expired'
  views: number
  clicks: number
  startDate: string
  endDate: string
  image?: string
}

export default function AdsControl() {
  const { showSuccess, showError, showStatus } = useToast()
  const [ads, setAds] = useState<Ad[]>([])
  const [loading, setLoading] = useState(true)

  const loadAds = async () => {
    try {
      console.log('🔍 Iniciando busca na coleção advertisements...')
      console.log('📦 Referência do banco:', db)
      
      const adsRef = collection(db, 'advertisements')
      console.log('📋 Referência da coleção:', adsRef)
      
      // Busca todos os documentos sem ordenação inicial
      // A ordenação será feita no código após processar os dados
      console.log('⏳ Executando query...')
      const querySnapshot = await getDocs(adsRef)
      
      console.log(`📊 Total de documentos encontrados: ${querySnapshot.size}`)
      console.log(`📄 IDs dos documentos:`, querySnapshot.docs.map(doc => doc.id))
      
      if (querySnapshot.empty) {
        console.warn('⚠️ A coleção advertisements está vazia ou não foi encontrada')
        console.warn('💡 Verifique:')
        console.warn('   1. Se a coleção "advertisements" existe no Firestore')
        console.warn('   2. Se as regras de segurança do Firestore permitem leitura')
        console.warn('   3. Se você está conectado ao projeto correto do Firebase')
        setAds([])
        setLoading(false)
        return
      }
      
      const adsData: Ad[] = []
      querySnapshot.forEach((doc) => {
        const data = doc.data()
        
        // Log completo para debug
        console.log(`📄 Documento ${doc.id}:`, data)
        
        // Função auxiliar para converter Timestamp ou string para formato de data
        const formatDateField = (field: any): string => {
          if (!field) return ''
          if (field instanceof Timestamp) {
            const date = field.toDate()
            const day = String(date.getDate()).padStart(2, '0')
            const month = String(date.getMonth() + 1).padStart(2, '0')
            const year = date.getFullYear()
            return `${day}/${month}/${year}`
          }
          if (typeof field === 'string') {
            return field
          }
          return ''
        }
        
        // Extrai informações do contato
        const contactName = data.contact?.name || data.contactName || ''
        
        // Extrai informações das amenities
        const bedrooms = data.amenities?.bedrooms || data.bedrooms || 0
        const bathrooms = data.amenities?.bathrooms || data.bathrooms || 0
        const area = data.amenities?.area || data.area || 0
        
        // Cria título baseado nos dados disponíveis
        let title = data.title || data.name || data.titulo || ''
        if (!title) {
          const parts: string[] = []
          if (bedrooms > 0) parts.push(`${bedrooms} quarto${bedrooms > 1 ? 's' : ''}`)
          if (bathrooms > 0) parts.push(`${bathrooms} banheiro${bathrooms > 1 ? 's' : ''}`)
          if (area > 0) parts.push(`${area}m²`)
          title = parts.length > 0 ? parts.join(', ') : `Anúncio ${doc.id.substring(0, 8)}`
        }
        
        // Extrai anunciante do contato ou advertiserId
        const advertiser = contactName || 
          data.advertiser || 
          data.advertiserName || 
          data.company || 
          data.anunciante || 
          data.advertiserId || 
          'Não informado'
        
        // Extrai tipo de imóvel
        const propertyType = data.propertyType || 
          data.type || 
          data.tipoImovel || 
          data.propertyType || 
          'Apartamento'
        
        adsData.push({
          id: doc.id,
          title: title,
          advertiser: advertiser,
          propertyType: propertyType,
          status: data.status || data.statusAd || 'pending',
          views: data.views || data.viewCount || data.visualizacoes || 0,
          clicks: data.clicks || data.clickCount || data.cliques || 0,
          startDate: formatDateField(data.startDate || data.start || data.dataInicio || data.createdAt),
          endDate: formatDateField(data.endDate || data.end || data.dataFim || data.expiresAt),
          image: data.image || data.imageUrl || data.photo || data.imagem || undefined
        } as Ad)
      })
      
      // Ordena por data de início se não foi ordenado pela query
      adsData.sort((a, b) => {
        if (!a.startDate && !b.startDate) return 0
        if (!a.startDate) return 1
        if (!b.startDate) return -1
        
        // Tenta converter para Date para comparação correta
        try {
          const dateA = a.startDate.includes('/') 
            ? new Date(a.startDate.split('/').reverse().join('-'))
            : new Date(a.startDate)
          const dateB = b.startDate.includes('/')
            ? new Date(b.startDate.split('/').reverse().join('-'))
            : new Date(b.startDate)
          
          if (!isNaN(dateA.getTime()) && !isNaN(dateB.getTime())) {
            return dateB.getTime() - dateA.getTime()
          }
        } catch (e) {
          // Se falhar, usa comparação de string
        }
        
        return b.startDate.localeCompare(a.startDate)
      })
      
      console.log(`✅ Processados ${adsData.length} anúncios`)
      if (adsData.length > 0) {
        console.log('📋 Exemplo de anúncio carregado:', adsData[0])
      } else {
        console.warn('⚠️ Nenhum anúncio foi processado.')
        console.warn('💡 Possíveis causas:')
        console.warn('   - A coleção está vazia')
        console.warn('   - Problema de permissões do Firestore')
        console.warn('   - Nome da coleção incorreto')
      }
      
      setAds(adsData)
    } catch (error: any) {
      console.error('❌ Erro ao carregar anúncios:', error)
      console.error('Detalhes do erro:', {
        message: error?.message || 'Erro desconhecido',
        code: error?.code || 'N/A',
        stack: error?.stack || undefined
      })
      
      // Verifica se é erro de permissão
      if (error?.code === 'permission-denied') {
        console.error('🚫 Erro de permissão! Verifique as regras de segurança do Firestore.')
        showError('Erro de permissão. Verifique as regras de segurança do Firestore.')
      } else if (error?.code === 'unavailable') {
        console.error('🌐 Firestore indisponível. Verifique sua conexão.')
        showError('Firestore indisponível. Verifique sua conexão.')
      } else {
        showError(`Erro ao carregar anúncios: ${error?.message || 'Erro desconhecido'}`)
      }
      
      setAds([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const loadAdsOnMount = async () => {
      setLoading(true)
      await loadAds()
      setLoading(false)
    }

    loadAdsOnMount()
  }, [])

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <CheckCircle size={18} className="status-icon active" />
      case 'pending':
        return <Clock size={18} className="status-icon pending" />
      case 'paused':
        return <XCircle size={18} className="status-icon paused" />
      case 'expired':
        return <XCircle size={18} className="status-icon expired" />
      default:
        return null
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'active':
        return 'Ativo'
      case 'pending':
        return 'Pendente'
      case 'paused':
        return 'Pausado'
      case 'expired':
        return 'Expirado'
      default:
        return status
    }
  }

  const [editingAd, setEditingAd] = useState<Ad | null>(null)
  const [actionAd, setActionAd] = useState<{ ad: Ad; action: 'activate' | 'pause' | 'delete' } | null>(null)
  const [editFormData, setEditFormData] = useState<Partial<Ad>>({})
  const [isCreatingAd, setIsCreatingAd] = useState(false)
  const [newAdFormData, setNewAdFormData] = useState<Partial<Ad>>({
    title: '',
    advertiser: '',
    propertyType: 'Apartamento',
    status: 'pending',
    views: 0,
    clicks: 0,
    startDate: '',
    endDate: ''
  })

  const handleStatusChange = (ad: Ad, newStatus: 'active' | 'paused') => {
    setActionAd({ ad, action: newStatus === 'active' ? 'activate' : 'pause' })
  }

  const confirmStatusChange = async () => {
    if (actionAd) {
      const newStatus = actionAd.action === 'activate' ? 'active' : 'paused'
      try {
        showStatus(actionAd.action === 'activate' ? 'Ativando anúncio...' : 'Pausando anúncio...')
        
        const adRef = doc(db, 'advertisements', actionAd.ad.id)
        await updateDoc(adRef, { status: newStatus })
        
        // Atualiza localmente para resposta imediata
        setAds(ads.map(ad => 
          ad.id === actionAd.ad.id ? { ...ad, status: newStatus } : ad
        ))
        
        showSuccess(actionAd.action === 'activate' ? 'Anúncio ativado com sucesso!' : 'Anúncio pausado com sucesso!')
        setActionAd(null)
      } catch (error) {
        console.error('Erro ao atualizar status do anúncio:', error)
        showError('Erro ao atualizar status. Tente novamente.')
        // Recarrega em caso de erro para garantir sincronização
        await loadAds()
      }
    }
  }

  const handleEdit = (ad: Ad) => {
    setEditingAd(ad)
    setEditFormData({
      title: ad.title,
      advertiser: ad.advertiser,
      propertyType: ad.propertyType,
      startDate: ad.startDate,
      endDate: ad.endDate,
      status: ad.status
    })
  }

  const handleSaveEdit = async () => {
    if (editingAd && editFormData) {
      try {
        showStatus('Salvando alterações...')
        
        const adRef = doc(db, 'advertisements', editingAd.id)
        await updateDoc(adRef, editFormData)
        
        // Recarrega a lista para garantir ordenação correta após edição
        await loadAds()
        
        showSuccess('Alterações salvas com sucesso!')
        setEditingAd(null)
        setEditFormData({})
      } catch (error) {
        console.error('Erro ao salvar alterações:', error)
        showError('Erro ao salvar alterações. Tente novamente.')
      }
    }
  }

  const handleCancelEdit = () => {
    setEditingAd(null)
    setEditFormData({})
    showError('Edição cancelada')
  }

  const handleCreateNew = () => {
    setIsCreatingAd(true)
    setNewAdFormData({
      title: '',
      advertiser: '',
      propertyType: 'Apartamento',
      status: 'pending',
      views: 0,
      clicks: 0,
      startDate: '',
      endDate: ''
    })
  }

  const handleCancelCreate = () => {
    setIsCreatingAd(false)
    setNewAdFormData({
      title: '',
      advertiser: '',
      propertyType: 'Apartamento',
      status: 'pending',
      views: 0,
      clicks: 0,
      startDate: '',
      endDate: ''
    })
  }

  const handleSaveNewAd = async () => {
    if (!newAdFormData.title || !newAdFormData.advertiser || !newAdFormData.startDate || !newAdFormData.endDate) {
      showError('Por favor, preencha todos os campos obrigatórios.')
      return
    }

    try {
      showStatus('Criando anúncio...')
      
      const adData = {
        title: newAdFormData.title,
        advertiser: newAdFormData.advertiser,
        propertyType: newAdFormData.propertyType || 'Apartamento',
        status: newAdFormData.status || 'pending',
        views: newAdFormData.views || 0,
        clicks: newAdFormData.clicks || 0,
        startDate: newAdFormData.startDate,
        endDate: newAdFormData.endDate
      }

      await addDoc(collection(db, 'advertisements'), adData)
      
      // Recarrega a lista para garantir ordenação correta
      await loadAds()
      
      showSuccess('Anúncio criado com sucesso!')
      setIsCreatingAd(false)
      setNewAdFormData({
        title: '',
        advertiser: '',
        propertyType: 'Apartamento',
        status: 'pending',
        views: 0,
        clicks: 0,
        startDate: '',
        endDate: ''
      })
    } catch (error) {
      console.error('Erro ao criar anúncio:', error)
      showError('Erro ao criar anúncio. Tente novamente.')
    }
  }

  const handleDelete = (ad: Ad) => {
    setActionAd({ ad, action: 'delete' })
  }

  const confirmDelete = async () => {
    if (actionAd && actionAd.action === 'delete') {
      try {
        showStatus('Excluindo anúncio...')
        
        const adRef = doc(db, 'advertisements', actionAd.ad.id)
        await deleteDoc(adRef)
        
        // Atualiza localmente para resposta imediata
        setAds(ads.filter(ad => ad.id !== actionAd.ad.id))
        
        showSuccess('Anúncio excluído com sucesso')
        setActionAd(null)
      } catch (error) {
        console.error('Erro ao excluir anúncio:', error)
        showError('Erro ao excluir anúncio. Tente novamente.')
        // Recarrega em caso de erro para garantir sincronização
        await loadAds()
      }
    }
  }

  const formatDateForInput = (dateStr: string) => {
    if (!dateStr) return ''
    
    // Se já está no formato YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return dateStr
    }
    
    // Se está no formato DD/MM/YYYY
    const parts = dateStr.split('/')
    if (parts.length === 3) {
      const [day, month, year] = parts
      return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
    }
    
    // Tenta converter de Timestamp ou ISO string
    try {
      const date = new Date(dateStr)
      if (!isNaN(date.getTime())) {
        return date.toISOString().split('T')[0]
      }
    } catch (e) {
      // Ignora erro
    }
    
    return ''
  }

  const formatDateForDisplay = (dateStr: string) => {
    if (!dateStr) return ''
    
    // Se já está no formato DD/MM/YYYY
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) {
      return dateStr
    }
    
    // Se está no formato YYYY-MM-DD
    const parts = dateStr.split('-')
    if (parts.length === 3) {
      const [year, month, day] = parts
      return `${day}/${month}/${year}`
    }
    
    // Tenta converter de Timestamp ou ISO string
    try {
      const date = new Date(dateStr)
      if (!isNaN(date.getTime())) {
        const day = String(date.getDate()).padStart(2, '0')
        const month = String(date.getMonth() + 1).padStart(2, '0')
        const year = date.getFullYear()
        return `${day}/${month}/${year}`
      }
    } catch (e) {
      // Ignora erro
    }
    
    return dateStr
  }

  const calculateCTR = (views: number, clicks: number) => {
    if (views === 0) return '0.00'
    return ((clicks / views) * 100).toFixed(2)
  }

  const totalViews = ads.reduce((sum, ad) => sum + ad.views, 0)
  const totalClicks = ads.reduce((sum, ad) => sum + ad.clicks, 0)
  const activeAds = ads.filter(ad => ad.status === 'active').length

  if (loading) {
    return (
      <div className="ads-control-section">
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          Carregando anúncios...
        </div>
      </div>
    )
  }

  return (
    <div className="ads-control-section">
      <div className="section-header">
        <h2 className="section-title">Controle de Anúncios</h2>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn-secondary" 
            onClick={async () => {
              setLoading(true)
              await loadAds()
            }}
            title="Recarregar anúncios"
          >
            <RefreshCw size={18} />
            <span>Recarregar</span>
          </button>
          <button className="btn-primary" onClick={handleCreateNew}>
            <Megaphone size={18} />
            <span>Novo Anúncio</span>
          </button>
        </div>
      </div>

      <div className="ads-stats">
        <div className="ad-stat-card">
          <div className="ad-stat-value">{activeAds}</div>
          <div className="ad-stat-label">Anúncios Ativos</div>
        </div>
        <div className="ad-stat-card">
          <div className="ad-stat-value">{totalViews.toLocaleString('pt-BR')}</div>
          <div className="ad-stat-label">Visualizações Totais</div>
        </div>
        <div className="ad-stat-card">
          <div className="ad-stat-value">{totalClicks.toLocaleString('pt-BR')}</div>
          <div className="ad-stat-label">Cliques Totais</div>
        </div>
        <div className="ad-stat-card">
          <div className="ad-stat-value">{calculateCTR(totalViews, totalClicks)}%</div>
          <div className="ad-stat-label">CTR Médio</div>
        </div>
      </div>

      <div className="ads-table-container">
        <table className="ads-table">
          <thead>
            <tr>
              <th>Anúncio</th>
              <th>Anunciante</th>
              <th>Tipo</th>
              <th>Status</th>
              <th>Visualizações</th>
              <th>Cliques</th>
              <th>CTR</th>
              <th>Período</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {ads.length === 0 ? (
              <tr>
                <td colSpan={9} style={{ textAlign: 'center', padding: '2rem' }}>
                  {loading ? 'Carregando anúncios...' : 'Nenhum anúncio encontrado na tabela advertisements'}
                </td>
              </tr>
            ) : (
              ads.map((ad) => (
              <tr key={ad.id}>
                <td className="table-ad-title">{ad.title || 'Sem título'}</td>
                <td className="table-advertiser">{ad.advertiser || 'Não informado'}</td>
                <td>
                  <span className="table-property-type">{ad.propertyType || 'Não especificado'}</span>
                </td>
                <td>
                  <div className="table-status">
                    {getStatusIcon(ad.status)}
                    <span>{getStatusLabel(ad.status)}</span>
                  </div>
                </td>
                <td className="table-metric">
                  <Eye size={16} />
                  <span>{ad.views.toLocaleString('pt-BR')}</span>
                </td>
                <td className="table-metric">{ad.clicks.toLocaleString('pt-BR')}</td>
                <td className="table-ctr">{calculateCTR(ad.views, ad.clicks)}%</td>
                <td className="table-dates">
                  <div>{ad.startDate || 'Não definida'}</div>
                  <div className="table-date-separator">até</div>
                  <div>{ad.endDate || 'Não definida'}</div>
                </td>
                <td>
                  <div className="table-actions">
                    {ad.status !== 'active' && (
                      <button 
                        className="btn-action"
                        onClick={() => handleStatusChange(ad, 'active')}
                        title="Ativar"
                      >
                        <Play size={16} />
                        <span>Ativar</span>
                      </button>
                    )}
                    {ad.status === 'active' && (
                      <button 
                        className="btn-action"
                        onClick={() => handleStatusChange(ad, 'paused')}
                        title="Pausar"
                      >
                        <Pause size={16} />
                        <span>Pausar</span>
                      </button>
                    )}
                    <button 
                      className="btn-action"
                      onClick={() => handleEdit(ad)}
                      title="Editar"
                    >
                      <Edit size={16} />
                      <span>Editar</span>
                    </button>
                    <button 
                      className="btn-action danger"
                      onClick={() => handleDelete(ad)}
                      title="Excluir"
                    >
                      <Trash2 size={16} />
                      <span>Excluir</span>
                    </button>
                  </div>
                </td>
              </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal de Edição */}
      {editingAd && (
        <div className="modal-overlay" onClick={handleCancelEdit}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Editar Anúncio</h3>
              <button className="modal-close" onClick={handleCancelEdit}>
                <X size={24} />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label htmlFor="edit-ad-title">Título do Anúncio</label>
                <input
                  id="edit-ad-title"
                  type="text"
                  className="form-input"
                  value={editFormData.title || ''}
                  onChange={(e) => setEditFormData({ ...editFormData, title: e.target.value })}
                  placeholder="Ex: Apartamento 3 quartos - Jardins"
                />
              </div>
              <div className="form-group">
                <label htmlFor="edit-ad-advertiser">Anunciante</label>
                <input
                  id="edit-ad-advertiser"
                  type="text"
                  className="form-input"
                  value={editFormData.advertiser || ''}
                  onChange={(e) => setEditFormData({ ...editFormData, advertiser: e.target.value })}
                  placeholder="Nome do anunciante"
                />
              </div>
              <div className="form-group">
                <label htmlFor="edit-ad-type">Tipo de Imóvel</label>
                <select
                  id="edit-ad-type"
                  className="form-input"
                  value={editFormData.propertyType || ''}
                  onChange={(e) => setEditFormData({ ...editFormData, propertyType: e.target.value })}
                >
                  <option value="Apartamento">Apartamento</option>
                  <option value="Casa">Casa</option>
                  <option value="Sobrado">Sobrado</option>
                  <option value="Terreno">Terreno</option>
                  <option value="Sala Comercial">Sala Comercial</option>
                  <option value="Cobertura">Cobertura</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="edit-ad-status">Status</label>
                <select
                  id="edit-ad-status"
                  className="form-input"
                  value={editFormData.status || ''}
                  onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value as Ad['status'] })}
                >
                  <option value="active">Ativo</option>
                  <option value="pending">Pendente</option>
                  <option value="paused">Pausado</option>
                  <option value="expired">Expirado</option>
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="edit-ad-start-date">Data de Início</label>
                  <input
                    id="edit-ad-start-date"
                    type="date"
                    className="form-input"
                    value={editFormData.startDate ? formatDateForInput(editFormData.startDate) : ''}
                    onChange={(e) => setEditFormData({ 
                      ...editFormData, 
                      startDate: formatDateForDisplay(e.target.value) 
                    })}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="edit-ad-end-date">Data de Fim</label>
                  <input
                    id="edit-ad-end-date"
                    type="date"
                    className="form-input"
                    value={editFormData.endDate ? formatDateForInput(editFormData.endDate) : ''}
                    onChange={(e) => setEditFormData({ 
                      ...editFormData, 
                      endDate: formatDateForDisplay(e.target.value) 
                    })}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={handleCancelEdit}>
                Cancelar
              </button>
              <button className="btn-primary" onClick={handleSaveEdit}>
                <Save size={18} />
                <span>Salvar Alterações</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Criação de Novo Anúncio */}
      {isCreatingAd && (
        <div className="modal-overlay" onClick={handleCancelCreate}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Novo Anúncio</h3>
              <button className="modal-close" onClick={handleCancelCreate}>
                <X size={24} />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label htmlFor="new-ad-title">Título do Anúncio *</label>
                <input
                  id="new-ad-title"
                  type="text"
                  className="form-input"
                  value={newAdFormData.title || ''}
                  onChange={(e) => setNewAdFormData({ ...newAdFormData, title: e.target.value })}
                  placeholder="Ex: Apartamento 3 quartos - Jardins"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="new-ad-advertiser">Anunciante *</label>
                <input
                  id="new-ad-advertiser"
                  type="text"
                  className="form-input"
                  value={newAdFormData.advertiser || ''}
                  onChange={(e) => setNewAdFormData({ ...newAdFormData, advertiser: e.target.value })}
                  placeholder="Nome do anunciante"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="new-ad-type">Tipo de Imóvel *</label>
                <select
                  id="new-ad-type"
                  className="form-input"
                  value={newAdFormData.propertyType || 'Apartamento'}
                  onChange={(e) => setNewAdFormData({ ...newAdFormData, propertyType: e.target.value })}
                >
                  <option value="Apartamento">Apartamento</option>
                  <option value="Casa">Casa</option>
                  <option value="Sobrado">Sobrado</option>
                  <option value="Terreno">Terreno</option>
                  <option value="Sala Comercial">Sala Comercial</option>
                  <option value="Cobertura">Cobertura</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="new-ad-status">Status *</label>
                <select
                  id="new-ad-status"
                  className="form-input"
                  value={newAdFormData.status || 'pending'}
                  onChange={(e) => setNewAdFormData({ ...newAdFormData, status: e.target.value as Ad['status'] })}
                >
                  <option value="pending">Pendente</option>
                  <option value="active">Ativo</option>
                  <option value="paused">Pausado</option>
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="new-ad-start-date">Data de Início *</label>
                  <input
                    id="new-ad-start-date"
                    type="date"
                    className="form-input"
                    value={newAdFormData.startDate ? formatDateForInput(newAdFormData.startDate) : ''}
                    onChange={(e) => setNewAdFormData({ 
                      ...newAdFormData, 
                      startDate: formatDateForDisplay(e.target.value) 
                    })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="new-ad-end-date">Data de Fim *</label>
                  <input
                    id="new-ad-end-date"
                    type="date"
                    className="form-input"
                    value={newAdFormData.endDate ? formatDateForInput(newAdFormData.endDate) : ''}
                    onChange={(e) => setNewAdFormData({ 
                      ...newAdFormData, 
                      endDate: formatDateForDisplay(e.target.value) 
                    })}
                    required
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={handleCancelCreate}>
                Cancelar
              </button>
              <button className="btn-primary" onClick={handleSaveNewAd}>
                <Save size={18} />
                <span>Criar Anúncio</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Confirmação de Ação */}
      {actionAd && (
        <div className="modal-overlay" onClick={() => setActionAd(null)}>
          <div className="modal-content modal-confirm" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              {actionAd.action === 'delete' && (
                <div className="modal-icon-wrapper danger">
                  <AlertTriangle size={32} />
                </div>
              )}
              <h3 className="modal-title">
                {actionAd.action === 'activate' && 'Ativar Anúncio'}
                {actionAd.action === 'pause' && 'Pausar Anúncio'}
                {actionAd.action === 'delete' && 'Excluir Anúncio'}
              </h3>
              <button className="modal-close" onClick={() => setActionAd(null)}>
                <X size={24} />
              </button>
            </div>
            <div className="modal-body">
              <p className="modal-message">
                {actionAd.action === 'activate' && (
                  <>Tem certeza que deseja <strong>ativar</strong> o anúncio <strong>"{actionAd.ad.title}"</strong>?</>
                )}
                {actionAd.action === 'pause' && (
                  <>Tem certeza que deseja <strong>pausar</strong> o anúncio <strong>"{actionAd.ad.title}"</strong>?</>
                )}
                {actionAd.action === 'delete' && (
                  <>Tem certeza que deseja <strong>excluir</strong> o anúncio <strong>"{actionAd.ad.title}"</strong>?</>
                )}
              </p>
              <div className="modal-details">
                <div className="detail-item">
                  <span className="detail-label">Anunciante:</span>
                  <span className="detail-value">{actionAd.ad.advertiser}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Tipo:</span>
                  <span className="detail-value">{actionAd.ad.propertyType}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Status Atual:</span>
                  <span className="detail-value">{getStatusLabel(actionAd.ad.status)}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Visualizações:</span>
                  <span className="detail-value">{actionAd.ad.views.toLocaleString('pt-BR')}</span>
                </div>
              </div>
              {actionAd.action === 'delete' && (
                <p className="modal-warning">
                  Esta ação não pode ser desfeita. O anúncio será excluído permanentemente.
                </p>
              )}
              {actionAd.action === 'pause' && (
                <p className="modal-info">
                  O anúncio será pausado e não será mais exibido até ser reativado.
                </p>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setActionAd(null)}>
                Cancelar
              </button>
              {actionAd.action === 'activate' && (
                <button className="btn-success" onClick={confirmStatusChange}>
                  <Play size={18} />
                  <span>Sim, ativar anúncio</span>
                </button>
              )}
              {actionAd.action === 'pause' && (
                <button className="btn-warning" onClick={confirmStatusChange}>
                  <Pause size={18} />
                  <span>Sim, pausar anúncio</span>
                </button>
              )}
              {actionAd.action === 'delete' && (
                <button className="btn-danger" onClick={confirmDelete}>
                  <Trash2 size={18} />
                  <span>Sim, excluir anúncio</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

