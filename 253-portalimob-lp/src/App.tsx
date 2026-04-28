import { useState, useEffect } from 'react'
import './App.css'
import './Dashboard.css'
import logo from '/01.1.png'
import { 
  Sparkles, 
  Home, 
  Search, 
  FileText, 
  Heart, 
  CreditCard, 
  Lock, 
  BarChart, 
  Download, 
  Bell, 
  Settings,
  ArrowRight,
  LogIn,
  Tag,
  Percent,
  Star,
  Zap
} from 'lucide-react'
import { onAuthStateChanged, signOut } from 'firebase/auth'
import type { User } from 'firebase/auth'
import { collection, getDocs, query, orderBy, where, onSnapshot } from 'firebase/firestore'
import { auth, db } from '../firebase'
import AuthModal from './components/AuthModal'
import Dashboard from './components/Dashboard'
import { useToast } from './contexts/ToastContext'

function App() {
  const { showSuccess, showError, showStatus } = useToast()
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    type: 'anunciante'
  })
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false)
  const [user, setUser] = useState<User | null>(null)
  const [offers, setOffers] = useState<Array<{
    id: string
    title: string
    description: string
    badge: string
    icon: 'tag' | 'percent' | 'star' | 'zap'
    featured: boolean
  }>>([])
  const [loadingOffers, setLoadingOffers] = useState(true)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser)
    })

    return () => unsubscribe()
  }, [])

  useEffect(() => {
    loadOffers()
    
    // Listener em tempo real para atualizar ofertas automaticamente
    const offersRef = collection(db, 'offers')
    const unsubscribe = onSnapshot(offersRef, () => {
      console.log('Ofertas atualizadas no Firebase, recarregando...')
      loadOffers()
    }, (error) => {
      console.error('Erro no listener de ofertas:', error)
    })
    
    return () => unsubscribe()
  }, [])

  const loadOffers = async () => {
    try {
      setLoadingOffers(true)
      const offersRef = collection(db, 'offers')
      
      // Primeiro tenta com a query completa (requer índice composto)
      let querySnapshot
      try {
        const q = query(
          offersRef, 
          where('active', '==', true),
          orderBy('order', 'asc')
        )
        querySnapshot = await getDocs(q)
      } catch (indexError) {
        // Se falhar (índice não criado), busca todas e filtra no cliente
        console.log('Índice composto não encontrado, buscando todas as ofertas...')
        const q = query(offersRef, orderBy('order', 'asc'))
        querySnapshot = await getDocs(q)
      }
      
      const offersData: Array<{
        id: string
        title: string
        description: string
        badge: string
        icon: 'tag' | 'percent' | 'star' | 'zap'
        featured: boolean
      }> = []
      
      querySnapshot.forEach((doc) => {
        const data = doc.data()
        // Filtra apenas ofertas ativas (active === true ou campo não existe)
        const isActive = data.active === undefined ? true : data.active === true
        
        if (isActive) {
          offersData.push({
            id: doc.id,
            title: data.title || '',
            description: data.description || '',
            badge: data.badge || '',
            icon: (data.icon || 'tag') as 'tag' | 'percent' | 'star' | 'zap',
            featured: data.featured || false,
            _order: data.order || 0
          } as any)
        }
      })
      
      // Ordena por ordem
      offersData.sort((a: any, b: any) => (a._order || 0) - (b._order || 0))
      
      console.log(`✅ Ofertas carregadas: ${offersData.length}`, offersData)
      if (offersData.length === 0) {
        console.warn('⚠️ Nenhuma oferta ativa encontrada. Verifique se as ofertas estão marcadas como "Ativa" no painel administrativo.')
      }
      setOffers(offersData)
    } catch (error) {
      console.error('Erro ao carregar ofertas:', error)
      // Último fallback: busca todas sem ordenação
      try {
        const offersRef = collection(db, 'offers')
        const querySnapshot = await getDocs(offersRef)
        
        const offersData: Array<{
          id: string
          title: string
          description: string
          badge: string
          icon: 'tag' | 'percent' | 'star' | 'zap'
          featured: boolean
        }> = []
        
        querySnapshot.forEach((doc) => {
          const data = doc.data()
          const isActive = data.active === undefined ? true : data.active === true
          
          if (isActive) {
            offersData.push({
              id: doc.id,
              title: data.title || '',
              description: data.description || '',
              badge: data.badge || '',
              icon: (data.icon || 'tag') as 'tag' | 'percent' | 'star' | 'zap',
              featured: data.featured || false
            })
          }
        })
        
        // Ordena por ordem
        offersData.sort((a, b) => {
          const docA = querySnapshot.docs.find(d => d.id === a.id)
          const docB = querySnapshot.docs.find(d => d.id === b.id)
          const orderA = docA?.data().order || 0
          const orderB = docB?.data().order || 0
          return orderA - orderB
        })
        
        console.log(`✅ Ofertas carregadas (fallback): ${offersData.length}`, offersData)
        if (offersData.length === 0) {
          console.warn('⚠️ Nenhuma oferta ativa encontrada. Verifique se as ofertas estão marcadas como "Ativa" no painel administrativo.')
        }
        setOffers(offersData)
      } catch (fallbackError) {
        console.error('Erro ao carregar ofertas (fallback final):', fallbackError)
        setOffers([])
      }
    } finally {
      setLoadingOffers(false)
    }
  }

  const handleAuthSuccess = (authenticatedUser: User) => {
    setUser(authenticatedUser)
  }

  const handleLogout = async () => {
    try {
      showStatus('Saindo...')
      await signOut(auth)
      setUser(null)
      showSuccess('Logout realizado com sucesso!')
    } catch (error) {
      console.error('Erro ao fazer logout:', error)
      showError('Erro ao fazer logout. Tente novamente.')
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    // Configure o número do WhatsApp aqui (formato: 5511999999999 - sem espaços, parênteses ou hífens)
    const whatsappNumber = '5511999999999' // Altere para o número da sua empresa
    const message = `Olá! Meu nome é ${formData.name}, email: ${formData.email}, telefone: ${formData.phone}. Sou ${formData.type === 'anunciante' ? 'anunciante' : 'cliente'} e gostaria de saber mais sobre o Acessus.`
    window.open(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`, '_blank')
  }

  // Se o usuário estiver logado, mostrar o dashboard
  if (user) {
    return <Dashboard user={user} onLogout={handleLogout} />
  }

  return (
    <div className="landing-page">
      {/* Header */}
      <header className="main-header">
        <div className="container">
          <div className="header-content">
            <div className="header-logo">
              <img src={logo} alt="Acessus Logo" className="header-logo-img" />
              <span className="header-logo-text">acessus</span>
            </div>
            <nav className="header-nav">
              <a href="#home" className="nav-link">HOME</a>
              <a href="#offers" className="nav-link">OFERTAS</a>
              <a href="#features" className="nav-link">FUNCIONALIDADES</a>
              <a href="#business" className="nav-link">SOBRE</a>
              <a href="#form-section" className="nav-link cta-nav">TESTE GRÁTIS</a>
              <button className="header-login-button" onClick={() => setIsAuthModalOpen(true)}>
                <LogIn size={18} />
                <span>LOGIN</span>
              </button>
            </nav>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="home" className="hero">
        <div className="container">
          <div className="hero-content">
            <h1 className="hero-title">acessus</h1>
            <p className="hero-subtitle">
              Uma nova experiência para o mercado imobiliário.
            </p>
            <div className="hero-cta">
              <button className="cta-primary" onClick={() => document.getElementById('form-section')?.scrollIntoView({ behavior: 'smooth' })}>
                INICIE ESSA EXPERIÊNCIA
              </button>
            </div>
            <div className="hero-download">
              <p className="download-prompt">Baixe o aplicativo nas Stores</p>
              <div className="download-buttons-inline">
                <a 
                  href="https://apps.apple.com" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="store-button app-store"
                >
                  <img src="/appstore-icon.png" alt="App Store" />
                </a>
                <a 
                  href="https://play.google.com" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="store-button google-play"
                >
                  <img src="/playstore-icon.png" alt="Google Play" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Offers Section */}
      <section id="offers" className="offers">
        <div className="container">
          <h2 className="section-title">
            Ofertas <span className="highlight-green">especiais</span> para você
          </h2>
          {loadingOffers ? (
            <div style={{ textAlign: 'center', padding: '3rem' }}>
              <p>Carregando ofertas...</p>
            </div>
          ) : offers.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: '#6B7280' }}>
              <p style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Nenhuma oferta disponível no momento.</p>
              <p style={{ fontSize: '0.9rem' }}>As ofertas aparecerão aqui quando forem cadastradas e ativadas pelo administrador.</p>
            </div>
          ) : (
            <div className="offers-grid">
              {offers.map((offer) => {
                const IconComponent = offer.icon === 'tag' ? Tag : 
                                     offer.icon === 'percent' ? Percent :
                                     offer.icon === 'star' ? Star : Zap
                return (
                  <div key={offer.id} className={`offer-card ${offer.featured ? 'featured' : ''}`}>
                    <div className={`offer-badge ${offer.featured ? 'featured-badge' : ''}`}>
                      {offer.badge}
                    </div>
                    <div className="offer-icon">
                      <IconComponent size={48} />
                    </div>
                    <h3>{offer.title}</h3>
                    <hr className="offer-divider" />
                    <p>{offer.description}</p>
                    <div className="offer-cta">
                      <button className="offer-button" onClick={() => document.getElementById('form-section')?.scrollIntoView({ behavior: 'smooth' })}>
                        Aproveitar Oferta <ArrowRight size={16} />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="features">
        <div className="container">
          <h2 className="section-title">
            Funcionalidades que <span className="highlight-green">transformam</span> buscas em negociações
          </h2>
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">
                <Sparkles size={48} />
              </div>
              <h3>Entrada rápida e segura</h3>
              <hr className="feature-divider" />
              <p>Login intuitivo com e-mail e senha, criação de perfis diferenciados (Cliente / Anunciante) e onboarding guiado para facilitar o primeiro acesso.</p>
              <a href="#features" className="feature-card-link">Ver Detalhes <ArrowRight size={16} /></a>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <Home size={48} />
              </div>
              <h3>Gestão completa de imóveis</h3>
              <hr className="feature-divider" />
              <p>Cadastre imóveis com fotos, descrição detalhada, preço, localização e diferenciais – tudo pelo celular.</p>
              <a href="#features" className="feature-card-link">Ver Detalhes <ArrowRight size={16} /></a>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <Search size={48} />
              </div>
              <h3>Busca inteligente</h3>
              <hr className="feature-divider" />
              <p>Filtros por tipo, valor, região e características para encontrar o imóvel ideal em poucos toques.</p>
              <a href="#features" className="feature-card-link">Ver Detalhes <ArrowRight size={16} /></a>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <FileText size={48} />
              </div>
              <h3>Página completa do imóvel</h3>
              <hr className="feature-divider" />
              <p>Galeria de imagens, informações completas e botão de contato rápido com o anunciante.</p>
              <a href="#features" className="feature-card-link">Ver Detalhes <ArrowRight size={16} /></a>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <Heart size={48} />
              </div>
              <h3>Lista de favoritos</h3>
              <hr className="feature-divider" />
              <p>Cliente pode salvar imóveis de interesse e acessar quando quiser.</p>
              <a href="#features" className="feature-card-link">Ver Detalhes <ArrowRight size={16} /></a>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <CreditCard size={48} />
              </div>
              <h3>Monetização integrada</h3>
              <hr className="feature-divider" />
              <p>Planos de anúncio mensais por unidade, com pagamento via Stripe, PagSeguro ou PicPay.</p>
              <a href="#features" className="feature-card-link">Ver Detalhes <ArrowRight size={16} /></a>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <Lock size={48} />
              </div>
              <h3>Gestão automática</h3>
              <hr className="feature-divider" />
              <p>Ao pagar → anúncio é ativado. Sem pagamento → anúncio pausado automaticamente.</p>
              <a href="#features" className="feature-card-link">Ver Detalhes <ArrowRight size={16} /></a>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <BarChart size={48} />
              </div>
              <h3>Dashboard do anunciante</h3>
              <hr className="feature-divider" />
              <p>Visualização dos imóveis cadastrados, ativações e destaques.</p>
              <a href="#features" className="feature-card-link">Ver Detalhes <ArrowRight size={16} /></a>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <Download size={48} />
              </div>
              <h3>Relatórios exportáveis</h3>
              <hr className="feature-divider" />
              <p>Histórico de anúncios e transações com exportação em CSV/Excel.</p>
              <a href="#features" className="feature-card-link">Ver Detalhes <ArrowRight size={16} /></a>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <Bell size={48} />
              </div>
              <h3>Notificações push</h3>
              <hr className="feature-divider" />
              <p>Alertas para novos contatos, renovação de planos e atualizações importantes.</p>
              <a href="#features" className="feature-card-link">Ver Detalhes <ArrowRight size={16} /></a>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <Settings size={48} />
              </div>
              <h3>Publicação nas lojas</h3>
              <hr className="feature-divider" />
              <p>Versão Android e iOS. Pronto para escalar e receber usuários em todo o Brasil.</p>
              <a href="#features" className="feature-card-link">Ver Detalhes <ArrowRight size={16} /></a>
            </div>
          </div>
        </div>
      </section>

      {/* Business Model Section */}
      <section id="business" className="business-model">
        <div className="container">
          <div className="business-content">
            <h2 className="section-title">
              Modelo de <span className="highlight-blue">Negócio</span>
            </h2>
            <div className="business-info">
              <p className="business-intro">
                O App é <strong>gratuito</strong> para usuários que buscam imóveis.
              </p>
              <p className="business-desc">
                Nosso faturamento vem de <strong>PLANOS DE ANÚNCIO</strong>, onde:
              </p>
              <div className="business-clients">
                <div className="client-type">Corretores</div>
                <div className="client-type">Imobiliárias</div>
                <div className="client-type">Incorporadoras</div>
                <div className="client-type">Loteadores</div>
              </div>
              <p className="business-footer">
                pagam mensalmente para anunciar seus imóveis.
                <br />
                Também abriremos espaço para publicidade externa e empreendimentos destacados dentro do app.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Form Section */}
      <section id="form-section" className="form-section">
        <div className="container">
          <div className="form-container">
            <h2 className="section-title">
              Pronto para <span className="highlight-green">transformar</span> seu negócio?
            </h2>
            <p className="form-subtitle">
              Preencha o formulário abaixo e nossa equipe entrará em contato em breve
            </p>
            <form className="lead-form" onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="name">Nome completo</label>
                <input
                  type="text"
                  id="name"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Seu nome"
                />
              </div>
              <div className="form-group">
                <label htmlFor="email">E-mail</label>
                <input
                  type="email"
                  id="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="seu@email.com"
                />
              </div>
              <div className="form-group">
                <label htmlFor="phone">Telefone</label>
                <input
                  type="tel"
                  id="phone"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="(11) 99999-9999"
                />
              </div>
              <div className="form-group">
                <label htmlFor="type">Eu sou</label>
                <select
                  id="type"
                  required
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                >
                  <option value="anunciante">Anunciante (Corretor/Imobiliária)</option>
                  <option value="cliente">Cliente (Buscando imóvel)</option>
                </select>
              </div>
              <button type="submit" className="submit-button">
                Quero Começar Agora
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />

      {/* Footer */}
      <footer className="footer">
        <div className="container">
          <div className="footer-content">
            <div className="footer-logo-container">
              <img src={logo} alt="Acessus Logo" className="footer-logo" />
              <span className="footer-logo-text">acessus</span>
            </div>
            <p className="footer-text">© 2024 Acessus. Todos os direitos reservados.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default App
