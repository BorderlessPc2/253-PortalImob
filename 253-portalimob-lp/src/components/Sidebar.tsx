import { useState } from 'react'
import { 
  LayoutDashboard, 
  Users, 
  BarChart3, 
  CreditCard, 
  Megaphone,
  Store,
  Tag,
  Menu,
  LogOut,
  ChevronLeft
} from 'lucide-react'
import logo from '/01.1.png'

interface SidebarProps {
  activeSection: string
  onSectionChange: (section: string) => void
  onLogout: () => void
}

export default function Sidebar({ activeSection, onSectionChange, onLogout }: SidebarProps) {
  const [isExpanded, setIsExpanded] = useState(true)

  const menuItems = [
    { id: 'metrics', label: 'Métricas', icon: LayoutDashboard },
    { id: 'subscriptions', label: 'Assinaturas', icon: CreditCard },
    { id: 'usage', label: 'Frequência de Uso', icon: BarChart3 },
    { id: 'ads', label: 'Controle de Anúncios', icon: Megaphone },
    { id: 'offers', label: 'Ofertas', icon: Tag },
    { id: 'users', label: 'Usuários', icon: Users },
    { id: 'sponsors', label: 'Acessus Shopping', icon: Store },
  ]

  return (
    <aside className={`dashboard-sidebar ${isExpanded ? 'expanded' : 'collapsed'}`}>
      <div className="sidebar-header">
        <div className="sidebar-logo">
          {isExpanded && (
            <>
              <img src={logo} alt="Acessus Logo" className="sidebar-logo-img" />
              <span className="sidebar-logo-text">acessus</span>
            </>
          )}
        </div>
        <button 
          className="sidebar-toggle" 
          onClick={() => setIsExpanded(!isExpanded)}
          aria-label={isExpanded ? 'Recolher sidebar' : 'Expandir sidebar'}
        >
          {isExpanded ? <ChevronLeft size={20} /> : <Menu size={20} />}
        </button>
      </div>

      <nav className="sidebar-nav">
        {menuItems.map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.id}
              className={`sidebar-nav-item ${activeSection === item.id ? 'active' : ''}`}
              onClick={() => onSectionChange(item.id)}
              title={!isExpanded ? item.label : undefined}
            >
              <Icon size={20} />
              {isExpanded && <span>{item.label}</span>}
            </button>
          )
        })}
      </nav>

      <div className="sidebar-footer">
        <button 
          className="sidebar-logout" 
          onClick={onLogout}
          title={!isExpanded ? 'Sair' : undefined}
        >
          <LogOut size={20} />
          {isExpanded && <span>Sair</span>}
        </button>
      </div>
    </aside>
  )
}

