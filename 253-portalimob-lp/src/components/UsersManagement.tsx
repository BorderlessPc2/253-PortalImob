import { useState, useEffect } from 'react'
import { Users, UserPlus, Mail, Calendar, Edit, Trash2 } from 'lucide-react'
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore'
import { db } from '../../firebase'
import { useToast } from '../contexts/ToastContext'
import UserModal, { type User } from './UserModal'

export default function UsersManagement() {
  const { showSuccess, showError, showStatus } = useToast()
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)

  useEffect(() => {
    loadUsers()
  }, [])

  const loadUsers = async () => {
    try {
      setLoading(true)
      const usersRef = collection(db, 'users')
      const querySnapshot = await getDocs(usersRef)
      
      const usersData: User[] = []
      querySnapshot.forEach((doc) => {
        const data = doc.data()
        usersData.push({
          id: doc.id,
          name: data.name || '',
          email: data.email || '',
          type: data.type || 'cliente',
          status: data.status || 'active',
          signupDate: data.signupDate || new Date().toLocaleDateString('pt-BR'),
          lastLogin: data.lastLogin || 'Nunca'
        } as User)
      })
      
      // Ordenar por data de cadastro (mais recente primeiro)
      usersData.sort((a, b) => {
        try {
          // Tenta converter data no formato DD/MM/YYYY
          const parseDate = (dateStr: string) => {
            if (!dateStr || dateStr === 'Nunca') return new Date(0)
            const parts = dateStr.split('/')
            if (parts.length === 3) {
              return new Date(`${parts[2]}-${parts[1]}-${parts[0]}`)
            }
            return new Date(dateStr)
          }
          const dateA = parseDate(a.signupDate)
          const dateB = parseDate(b.signupDate)
          return dateB.getTime() - dateA.getTime()
        } catch {
          return 0
        }
      })
      
      setUsers(usersData)
    } catch (error) {
      console.error('Erro ao carregar usuários:', error)
      showError('Erro ao carregar usuários. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  const handleAddUser = () => {
    setEditingUser(null)
    setIsModalOpen(true)
  }

  const handleEditUser = (user: User) => {
    setEditingUser(user)
    setIsModalOpen(true)
  }

  const handleDeleteUser = async (userId: string) => {
    if (!confirm('Tem certeza que deseja excluir este usuário?')) {
      return
    }

    try {
      showStatus('Excluindo usuário...')
      await deleteDoc(doc(db, 'users', userId))
      showSuccess('Usuário excluído com sucesso!')
      loadUsers()
    } catch (error) {
      console.error('Erro ao excluir usuário:', error)
      showError('Erro ao excluir usuário. Tente novamente.')
    }
  }

  const handleSaveUser = async (userData: Omit<User, 'id'>) => {
    try {
      if (editingUser && editingUser.id) {
        const userRef = doc(db, 'users', editingUser.id)
        await updateDoc(userRef, {
          name: userData.name,
          email: userData.email,
          type: userData.type,
          status: userData.status,
          signupDate: userData.signupDate,
          lastLogin: userData.lastLogin
        })
      } else {
        await addDoc(collection(db, 'users'), userData)
      }
      loadUsers()
    } catch (error) {
      console.error('Erro ao salvar usuário:', error)
      throw new Error('Erro ao salvar usuário. Tente novamente.')
    }
  }

  const totalUsers = users.length
  const activeUsers = users.filter(u => u.status === 'active').length
  const advertisers = users.filter(u => u.type === 'anunciante').length
  const clients = users.filter(u => u.type === 'cliente').length

  return (
    <div className="users-management-section">
      <div className="section-header">
        <h2 className="section-title">Gerenciamento de Usuários</h2>
        <button className="btn-primary" onClick={handleAddUser}>
          <UserPlus size={18} />
          <span>Adicionar Usuário</span>
        </button>
      </div>

      <div className="users-stats">
        <div className="user-stat-card">
          <Users size={24} className="stat-icon" />
          <div className="stat-content">
            <div className="stat-value">{totalUsers}</div>
            <div className="stat-label">Total de Usuários</div>
          </div>
        </div>
        <div className="user-stat-card">
          <Users size={24} className="stat-icon active" />
          <div className="stat-content">
            <div className="stat-value">{activeUsers}</div>
            <div className="stat-label">Usuários Ativos</div>
          </div>
        </div>
        <div className="user-stat-card">
          <Users size={24} className="stat-icon advertiser" />
          <div className="stat-content">
            <div className="stat-value">{advertisers}</div>
            <div className="stat-label">Anunciantes</div>
          </div>
        </div>
        <div className="user-stat-card">
          <Users size={24} className="stat-icon client" />
          <div className="stat-content">
            <div className="stat-value">{clients}</div>
            <div className="stat-label">Clientes</div>
          </div>
        </div>
      </div>

      <div className="users-table-container">
        {loading ? (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <p>Carregando usuários...</p>
          </div>
        ) : users.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <p>Nenhum usuário cadastrado ainda.</p>
          </div>
        ) : (
          <table className="users-table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>E-mail</th>
                <th>Tipo</th>
                <th>Status</th>
                <th>Data de Cadastro</th>
                <th>Último Login</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td className="table-user-name">{user.name}</td>
                  <td className="table-user-email">
                    <Mail size={14} />
                    <span>{user.email}</span>
                  </td>
                  <td>
                    <span className={`table-user-type ${user.type}`}>
                      {user.type === 'anunciante' ? 'Anunciante' : 'Cliente'}
                    </span>
                  </td>
                  <td>
                    <span className={`table-user-status ${user.status}`}>
                      {user.status === 'active' ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="table-date">
                    <Calendar size={14} />
                    <span>{user.signupDate}</span>
                  </td>
                  <td className="table-date">{user.lastLogin}</td>
                  <td>
                    <div className="table-actions">
                      <button 
                        className="btn-action" 
                        onClick={() => handleEditUser(user)}
                        title="Editar usuário"
                      >
                        <Edit size={16} />
                      </button>
                      <button 
                        className="btn-action danger" 
                        onClick={() => user.id && handleDeleteUser(user.id)}
                        title="Excluir usuário"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <UserModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setEditingUser(null)
        }}
        onSave={handleSaveUser}
        editingUser={editingUser}
      />
    </div>
  )
}

