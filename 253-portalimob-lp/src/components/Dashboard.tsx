import { useState } from 'react'
import type { User } from 'firebase/auth'
import Sidebar from './Sidebar'
import MetricsCards from './MetricsCards'
import Subscriptions from './Subscriptions'
import UsageFrequency from './UsageFrequency'
import AdsControl from './AdsControl'
import UsersManagement from './UsersManagement'
import SponsorsManagement from './SponsorsManagement'
import OffersManagement from './OffersManagement'
import { useToast } from '../contexts/ToastContext'

interface DashboardProps {
  user: User
  onLogout: () => void
}

export default function Dashboard({ user, onLogout }: DashboardProps) {
  const { showStatus } = useToast()
  const [activeSection, setActiveSection] = useState('metrics')

  const handleSectionChange = (section: string) => {
    const sectionNames: Record<string, string> = {
      metrics: 'Métricas Gerais',
      subscriptions: 'Assinaturas',
      usage: 'Frequência de Uso',
      ads: 'Controle de Anúncios',
      offers: 'Ofertas',
      users: 'Usuários',
      sponsors: 'Acessus Shopping'
    }
    showStatus(`Carregando ${sectionNames[section] || 'página'}...`)
    setActiveSection(section)
  }

  const renderContent = () => {
    switch (activeSection) {
      case 'metrics':
        return <MetricsCards />
      case 'subscriptions':
        return <Subscriptions />
      case 'usage':
        return <UsageFrequency />
      case 'ads':
        return <AdsControl />
      case 'offers':
        return <OffersManagement />
      case 'users':
        return <UsersManagement />
      case 'sponsors':
        return <SponsorsManagement />
      default:
        return <MetricsCards />
    }
  }

  return (
    <div className="dashboard-container">
      <Sidebar 
        activeSection={activeSection}
        onSectionChange={handleSectionChange}
        onLogout={onLogout}
      />
      <main className="dashboard-main">
        <div className="dashboard-header">
          <h1 className="dashboard-title">
            {activeSection === 'metrics' && 'Métricas Gerais'}
            {activeSection === 'subscriptions' && 'Assinaturas'}
            {activeSection === 'usage' && 'Frequência de Uso'}
            {activeSection === 'ads' && 'Controle de Anúncios'}
            {activeSection === 'offers' && 'Ofertas'}
            {activeSection === 'users' && 'Usuários'}
            {activeSection === 'sponsors' && 'Acessus Shopping'}
          </h1>
          <div className="dashboard-user-info">
            <span className="user-email">{user.email}</span>
          </div>
        </div>
        <div className="dashboard-content">
          {renderContent()}
        </div>
      </main>
    </div>
  )
}

