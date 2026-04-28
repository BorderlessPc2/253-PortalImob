import { useState, useEffect } from 'react'
import { CreditCard, CheckCircle, XCircle, Clock, Edit, X, Save, AlertTriangle } from 'lucide-react'
import { useToast } from '../contexts/ToastContext'
import { collection, getDocs, doc, updateDoc, Timestamp } from 'firebase/firestore'
import { db } from '../../firebase'

interface Subscription {
  id: string
  user: string
  name: string
  email: string
  plan: string
  role: string
  status: string
  amount: string
  startDate: string
  endDate: string
  signupDate?: string
}

export default function Subscriptions() {
  const { showSuccess, showError, showStatus } = useToast()
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([])
  const [loading, setLoading] = useState(true)

  const [editingSubscription, setEditingSubscription] = useState<Subscription | null>(null)
  const [cancelSubscription, setCancelSubscription] = useState<Subscription | null>(null)
  const [editFormData, setEditFormData] = useState<Partial<Subscription>>({})
  const [isCreating, setIsCreating] = useState(false)
  const [newSubscription, setNewSubscription] = useState<Partial<Subscription>>({
    user: '',
    email: '',
    plan: 'Básico',
    status: 'pending',
    amount: 'R$ 99,90',
    startDate: '',
    endDate: ''
  })

  const loadSubscriptions = async () => {
    try {
      setLoading(true)
      console.log('📋 Buscando assinaturas da coleção users...')
      
      const usersRef = collection(db, 'users')
      const querySnapshot = await getDocs(usersRef)
      
      console.log(`📊 Total de usuários encontrados: ${querySnapshot.size}`)
      
      const subscriptionsData: Subscription[] = []
      
      querySnapshot.forEach((doc) => {
        const data = doc.data()
        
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
        
        // Extrai o role (plano) do usuário
        const role = data.role || data.plan || 'cliente'
        
        // Mapeia role para plano e valor
        const planMap: Record<string, { plan: string; amount: string }> = {
          'premium': { plan: 'Premium', amount: 'R$ 299,90' },
          'intermediario': { plan: 'Intermediário', amount: 'R$ 199,90' },
          'basico': { plan: 'Básico', amount: 'R$ 99,90' },
          'anunciante': { plan: 'Básico', amount: 'R$ 99,90' },
          'cliente': { plan: 'Gratuito', amount: 'R$ 0,00' }
        }
        
        const planInfo = planMap[role.toLowerCase()] || { plan: role, amount: 'R$ 0,00' }
        
        // Determina status baseado no role
        // Se tem role de anunciante/premium/intermediario/basico, está ativo
        const status = (role && role !== 'cliente' && role !== 'gratuito') ? 'active' : 'pending'
        
        // Usa signupDate como startDate se disponível
        const signupDate = formatDateField(data.signupDate || data.createdAt || data.created)
        
        // Calcula endDate (30 dias após signupDate ou usa endDate se existir)
        let endDate = formatDateField(data.endDate || data.expiresAt)
        if (!endDate && signupDate) {
          try {
            const parts = signupDate.split('/')
            if (parts.length === 3) {
              const date = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`)
              date.setMonth(date.getMonth() + 1) // Adiciona 1 mês
              const day = String(date.getDate()).padStart(2, '0')
              const month = String(date.getMonth() + 1).padStart(2, '0')
              const year = date.getFullYear()
              endDate = `${day}/${month}/${year}`
            }
          } catch (e) {
            // Ignora erro
          }
        }
        
        subscriptionsData.push({
          id: doc.id,
          user: data.name || data.user || 'Usuário',
          name: data.name || data.user || 'Usuário',
          email: data.email || '',
          plan: planInfo.plan,
          role: role,
          status: status,
          amount: planInfo.amount,
          startDate: signupDate || '',
          endDate: endDate || '',
          signupDate: signupDate
        } as Subscription)
      })
      
      // Ordena por data de cadastro (mais recente primeiro)
      subscriptionsData.sort((a, b) => {
        if (!a.startDate && !b.startDate) return 0
        if (!a.startDate) return 1
        if (!b.startDate) return -1
        try {
          const dateA = new Date(a.startDate.split('/').reverse().join('-'))
          const dateB = new Date(b.startDate.split('/').reverse().join('-'))
          return dateB.getTime() - dateA.getTime()
        } catch (e) {
          return b.startDate.localeCompare(a.startDate)
        }
      })
      
      console.log(`✅ Processadas ${subscriptionsData.length} assinaturas`)
      setSubscriptions(subscriptionsData)
    } catch (error) {
      console.error('❌ Erro ao carregar assinaturas:', error)
      showError('Erro ao carregar assinaturas')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSubscriptions()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <CheckCircle size={18} className="status-icon active" />
      case 'pending':
        return <Clock size={18} className="status-icon pending" />
      case 'cancelled':
        return <XCircle size={18} className="status-icon cancelled" />
      default:
        return null
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'active':
        return 'Ativa'
      case 'pending':
        return 'Pendente'
      case 'cancelled':
        return 'Cancelada'
      default:
        return status
    }
  }

  const handleEdit = (subscription: Subscription) => {
    setEditingSubscription(subscription)
    setEditFormData({
      user: subscription.user,
      email: subscription.email,
      plan: subscription.plan,
      amount: subscription.amount,
      startDate: subscription.startDate,
      endDate: subscription.endDate,
      status: subscription.status
    })
  }

  const handleSaveEdit = async () => {
    if (editingSubscription && editFormData) {
      try {
        showStatus('Salvando alterações...')
        const userRef = doc(db, 'users', editingSubscription.id)
        
        // Mapeia plano para role
        const planToRole: Record<string, string> = {
          'Premium': 'premium',
          'Intermediário': 'intermediario',
          'Básico': 'basico',
          'Gratuito': 'cliente'
        }
        
        const newRole = planToRole[editFormData.plan as string] || editFormData.plan?.toLowerCase() || editingSubscription.role
        
        const updateData: any = {
          role: newRole
        }
        
        // Atualiza nome e email se foram alterados
        if (editFormData.user) updateData.name = editFormData.user
        if (editFormData.email) updateData.email = editFormData.email
        
        await updateDoc(userRef, updateData)
        
        await loadSubscriptions()
        showSuccess('Alterações salvas com sucesso!')
        setEditingSubscription(null)
        setEditFormData({})
      } catch (error) {
        console.error('Erro ao salvar alterações:', error)
        showError('Erro ao salvar alterações')
      }
    }
  }

  const handleCancelEdit = () => {
    setEditingSubscription(null)
    setEditFormData({})
    showError('Edição cancelada')
  }

  const handleCancelSubscription = async () => {
    if (cancelSubscription) {
      try {
        showStatus('Cancelando assinatura...')
        const userRef = doc(db, 'users', cancelSubscription.id)
        // Muda o role para 'cliente' (gratuito) para cancelar a assinatura
        await updateDoc(userRef, { role: 'cliente' })
        
        await loadSubscriptions()
        showSuccess('Assinatura cancelada com sucesso')
        setCancelSubscription(null)
      } catch (error) {
        console.error('Erro ao cancelar assinatura:', error)
        showError('Erro ao cancelar assinatura')
      }
    }
  }


  const handleCreateSubscription = async () => {
    if (!newSubscription.user || !newSubscription.email) {
      showError('Preencha todos os campos obrigatórios')
      return
    }

    try {
      showStatus('Criando assinatura...')
      
      // Busca o usuário pelo email
      const usersRef = collection(db, 'users')
      const querySnapshot = await getDocs(usersRef)
      
      let userDoc: any = null
      querySnapshot.forEach((doc) => {
        if (doc.data().email === newSubscription.email) {
          userDoc = doc
        }
      })
      
      if (!userDoc) {
        showError('Usuário não encontrado com este e-mail')
        return
      }
      
      // Mapeia plano para role
      const planToRole: Record<string, string> = {
        'Premium': 'premium',
        'Intermediário': 'intermediario',
        'Básico': 'basico',
        'Gratuito': 'cliente'
      }
      
      const role = planToRole[newSubscription.plan as string] || 'basico'
      
      const userRef = doc(db, 'users', userDoc.id)
      await updateDoc(userRef, {
        role: role,
        name: newSubscription.user
      })
      
      await loadSubscriptions()
      showSuccess('Assinatura criada com sucesso!')
      setIsCreating(false)
      setNewSubscription({
        user: '',
        email: '',
        plan: 'Básico',
        status: 'pending',
        amount: 'R$ 99,90',
        startDate: '',
        endDate: ''
      })
    } catch (error) {
      console.error('Erro ao criar assinatura:', error)
      showError('Erro ao criar assinatura')
    }
  }

  const handleCancelCreate = () => {
    setIsCreating(false)
    setNewSubscription({
      user: '',
      email: '',
      plan: 'Básico',
      status: 'pending',
      amount: 'R$ 99,90',
      startDate: '',
      endDate: ''
    })
  }

  if (loading) {
    return (
      <div className="subscriptions-section">
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          Carregando assinaturas...
        </div>
      </div>
    )
  }

  return (
    <div className="subscriptions-section">
      <div className="section-header">
        <h2 className="section-title">Assinaturas</h2>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '0.5rem 0 0 0' }}>
          Baseado no campo <strong>role</strong> da coleção <strong>users</strong>
        </p>
        <button className="btn-primary" onClick={() => setIsCreating(true)}>
          <CreditCard size={18} />
          <span>Atribuir Plano</span>
        </button>
      </div>

      <div className="subscriptions-table-container">
        <table className="subscriptions-table">
          <thead>
            <tr>
              <th>Usuário</th>
              <th>E-mail</th>
              <th>Plano</th>
              <th>Valor</th>
              <th>Status</th>
              <th>Início</th>
              <th>Fim</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {subscriptions.length > 0 ? subscriptions.map((sub) => (
              <tr key={sub.id}>
                <td className="table-user">{sub.name || sub.user}</td>
                <td className="table-email">{sub.email}</td>
                <td>
                  <span className="table-plan">{sub.plan}</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginTop: '0.25rem' }}>
                    Role: {sub.role || 'N/A'}
                  </span>
                </td>
                <td className="table-amount">{sub.amount}</td>
                <td>
                  <div className="table-status">
                    {getStatusIcon(sub.status)}
                    <span>{getStatusLabel(sub.status)}</span>
                  </div>
                </td>
                <td className="table-date">{sub.startDate || 'N/A'}</td>
                <td className="table-date">{sub.endDate || 'N/A'}</td>
                <td>
                  <div className="table-actions">
                    <button 
                      className="btn-action" 
                      onClick={() => handleEdit(sub)}
                      disabled={sub.status === 'cancelled'}
                    >
                      <Edit size={16} />
                      <span>Editar</span>
                    </button>
                    {sub.status !== 'cancelled' && (
                      <button 
                        className="btn-action danger" 
                        onClick={() => setCancelSubscription(sub)}
                      >
                        <X size={16} />
                        <span>Cancelar</span>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            )) : (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '2rem' }}>
                  Nenhuma assinatura encontrada na coleção users
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal de Edição */}
      {editingSubscription && (
        <div className="modal-overlay" onClick={handleCancelEdit}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Editar Assinatura</h3>
              <button className="modal-close" onClick={handleCancelEdit}>
                <X size={24} />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                Edite o plano do usuário. O campo <strong>role</strong> será atualizado na coleção <strong>users</strong>.
              </p>
              <div className="form-group">
                <label htmlFor="edit-user">Usuário</label>
                <input
                  id="edit-user"
                  type="text"
                  className="form-input"
                  value={editFormData.user || ''}
                  onChange={(e) => setEditFormData({ ...editFormData, user: e.target.value })}
                  disabled
                  style={{ opacity: 0.6, cursor: 'not-allowed' }}
                />
                <small style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem', display: 'block' }}>
                  Nome não pode ser alterado aqui
                </small>
              </div>
              <div className="form-group">
                <label htmlFor="edit-email">E-mail</label>
                <input
                  id="edit-email"
                  type="email"
                  className="form-input"
                  value={editFormData.email || ''}
                  onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                  disabled
                  style={{ opacity: 0.6, cursor: 'not-allowed' }}
                />
                <small style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem', display: 'block' }}>
                  E-mail não pode ser alterado aqui
                </small>
              </div>
              <div className="form-group">
                <label htmlFor="edit-plan">Plano (Role)</label>
                <select
                  id="edit-plan"
                  className="form-input"
                  value={editFormData.plan || ''}
                  onChange={(e) => {
                    const plan = e.target.value
                    const amount = plan === 'Premium' ? 'R$ 299,90' : plan === 'Básico' ? 'R$ 99,90' : plan === 'Gratuito' ? 'R$ 0,00' : 'R$ 199,90'
                    setEditFormData({ ...editFormData, plan, amount })
                  }}
                >
                  <option value="Gratuito">Gratuito - R$ 0,00</option>
                  <option value="Básico">Básico - R$ 99,90</option>
                  <option value="Intermediário">Intermediário - R$ 199,90</option>
                  <option value="Premium">Premium - R$ 299,90</option>
                </select>
                <small style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem', display: 'block' }}>
                  Isso atualizará o campo <strong>role</strong> do usuário
                </small>
              </div>
              <div className="form-group">
                <label htmlFor="edit-amount">Valor</label>
                <input
                  id="edit-amount"
                  type="text"
                  className="form-input"
                  value={editFormData.amount || ''}
                  disabled
                  style={{ opacity: 0.6, cursor: 'not-allowed' }}
                />
                <small style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem', display: 'block' }}>
                  Valor é definido automaticamente pelo plano
                </small>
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

      {/* Modal de Criação */}
      {isCreating && (
        <div className="modal-overlay" onClick={handleCancelCreate}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Atribuir Plano a Usuário</h3>
              <button className="modal-close" onClick={handleCancelCreate}>
                <X size={24} />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                Busque um usuário existente pelo e-mail e atribua um plano. O campo <strong>role</strong> será atualizado na coleção <strong>users</strong>.
              </p>
              <div className="form-group">
                <label htmlFor="new-user">Nome do Usuário *</label>
                <input
                  id="new-user"
                  type="text"
                  className="form-input"
                  value={newSubscription.user || ''}
                  onChange={(e) => setNewSubscription({ ...newSubscription, user: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="new-email">E-mail do Usuário *</label>
                <input
                  id="new-email"
                  type="email"
                  className="form-input"
                  value={newSubscription.email || ''}
                  onChange={(e) => setNewSubscription({ ...newSubscription, email: e.target.value })}
                  required
                  placeholder="usuario@email.com"
                />
                <small style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem', display: 'block' }}>
                  O usuário deve existir na coleção users com este e-mail
                </small>
              </div>
              <div className="form-group">
                <label htmlFor="new-plan">Plano</label>
                <select
                  id="new-plan"
                  className="form-input"
                  value={newSubscription.plan || 'Básico'}
                  onChange={(e) => {
                    const plan = e.target.value
                    const amount = plan === 'Premium' ? 'R$ 299,90' : plan === 'Básico' ? 'R$ 99,90' : plan === 'Gratuito' ? 'R$ 0,00' : 'R$ 199,90'
                    setNewSubscription({ ...newSubscription, plan, amount })
                  }}
                >
                  <option value="Gratuito">Gratuito - R$ 0,00</option>
                  <option value="Básico">Básico - R$ 99,90</option>
                  <option value="Intermediário">Intermediário - R$ 199,90</option>
                  <option value="Premium">Premium - R$ 299,90</option>
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={handleCancelCreate}>
                Cancelar
              </button>
              <button className="btn-primary" onClick={handleCreateSubscription}>
                <Save size={18} />
                <span>Criar Assinatura</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Confirmação de Cancelamento */}
      {cancelSubscription && (
        <div className="modal-overlay" onClick={() => setCancelSubscription(null)}>
          <div className="modal-content modal-confirm" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-icon-wrapper danger">
                <AlertTriangle size={32} />
              </div>
              <h3 className="modal-title">Cancelar Assinatura</h3>
              <button className="modal-close" onClick={() => setCancelSubscription(null)}>
                <X size={24} />
              </button>
            </div>
            <div className="modal-body">
              <p className="modal-message">
                Tem certeza que deseja cancelar a assinatura de <strong>{cancelSubscription.user}</strong>?
              </p>
              <div className="modal-details">
                <div className="detail-item">
                  <span className="detail-label">Plano:</span>
                  <span className="detail-value">{cancelSubscription.plan}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">E-mail:</span>
                  <span className="detail-value">{cancelSubscription.email}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Valor:</span>
                  <span className="detail-value">{cancelSubscription.amount}</span>
                </div>
              </div>
              <p className="modal-warning">
                Esta ação não pode ser desfeita. A assinatura será cancelada imediatamente.
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setCancelSubscription(null)}>
                Não, manter ativa
              </button>
              <button className="btn-danger" onClick={handleCancelSubscription}>
                <X size={18} />
                <span>Sim, cancelar assinatura</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

