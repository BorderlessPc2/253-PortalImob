import { useState, type FormEvent } from 'react'
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth'
import type { User } from 'firebase/auth'
import { auth } from '../../firebase'
import { X, ArrowLeft } from 'lucide-react'
import { useToast } from '../contexts/ToastContext'

interface AuthModalProps {
  isOpen: boolean
  onClose: () => void
  onAuthSuccess: (user: User) => void
}

export default function AuthModal({ isOpen, onClose, onAuthSuccess }: AuthModalProps) {
  const { showSuccess, showError, showStatus } = useToast()
  const [activeTab, setActiveTab] = useState<'login' | 'signup'>('login')
  const [showForgotPassword, setShowForgotPassword] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [resetEmailSent, setResetEmailSent] = useState(false)

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    showStatus('Realizando login...')

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password)
      onAuthSuccess(userCredential.user)
      showSuccess('Login realizado com sucesso!')
      resetForm()
      onClose()
    } catch (err: any) {
      const errorMessage = err.message || 'Erro ao fazer login. Verifique suas credenciais.'
      setError(errorMessage)
      showError('Falha ao fazer login. Verifique suas credenciais.')
    } finally {
      setLoading(false)
    }
  }

  const handleSignup = async (e: FormEvent) => {
    e.preventDefault()
    setError('')

    if (password !== confirmPassword) {
      setError('As senhas não coincidem')
      showError('As senhas não coincidem')
      return
    }

    if (password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres')
      showError('A senha deve ter pelo menos 6 caracteres')
      return
    }

    setLoading(true)
    showStatus('Criando conta...')

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password)
      onAuthSuccess(userCredential.user)
      showSuccess('Conta criada com sucesso!')
      resetForm()
      onClose()
    } catch (err: any) {
      let errorMessage = 'Erro ao criar conta. Tente novamente.'
      
      if (err.code === 'auth/email-already-in-use') {
        errorMessage = 'Este e-mail já está em uso. Faça login ou use outro e-mail.'
      } else if (err.code === 'auth/invalid-email') {
        errorMessage = 'E-mail inválido. Verifique o formato do e-mail.'
      } else if (err.code === 'auth/weak-password') {
        errorMessage = 'Senha muito fraca. Use uma senha mais forte.'
      }
      
      setError(errorMessage)
      showError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const handleForgotPassword = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    
    if (!email) {
      setError('Por favor, insira seu e-mail')
      showError('Por favor, insira seu e-mail')
      return
    }

    setLoading(true)
    showStatus('Enviando email de recuperação...')

    try {
      await sendPasswordResetEmail(auth, email)
      setResetEmailSent(true)
      showSuccess('Email de recuperação enviado! Verifique sua caixa de entrada.')
    } catch (err: any) {
      let errorMessage = 'Erro ao enviar email de recuperação. Tente novamente.'
      
      if (err.code === 'auth/user-not-found') {
        errorMessage = 'Este e-mail não está cadastrado.'
      } else if (err.code === 'auth/invalid-email') {
        errorMessage = 'E-mail inválido. Verifique o formato do e-mail.'
      } else if (err.code === 'auth/too-many-requests') {
        errorMessage = 'Muitas tentativas. Aguarde alguns minutos antes de tentar novamente.'
      }
      
      setError(errorMessage)
      showError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const resetForm = () => {
    setEmail('')
    setPassword('')
    setConfirmPassword('')
    setError('')
    setShowForgotPassword(false)
    setResetEmailSent(false)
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

        <div className="auth-modal-tabs">
          <button
            className={`auth-tab ${activeTab === 'login' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('login')
              resetForm()
            }}
          >
            Login
          </button>
          <button
            className={`auth-tab ${activeTab === 'signup' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('signup')
              resetForm()
            }}
          >
            Cadastro
          </button>
        </div>

        <div className="auth-modal-content">
          {showForgotPassword ? (
            <div className="auth-form">
              <button 
                className="auth-back-button"
                onClick={() => {
                  setShowForgotPassword(false)
                  setResetEmailSent(false)
                  setError('')
                }}
              >
                <ArrowLeft size={20} />
                Voltar
              </button>
              
              <h2 className="auth-form-title">Recuperar Senha</h2>
              
              {resetEmailSent ? (
                <div className="auth-success-message">
                  <p>Email de recuperação enviado com sucesso!</p>
                  <p className="auth-success-subtitle">
                    Verifique sua caixa de entrada e siga as instruções para redefinir sua senha.
                  </p>
                  <button 
                    className="auth-submit-button"
                    onClick={() => {
                      setShowForgotPassword(false)
                      setResetEmailSent(false)
                      setEmail('')
                    }}
                  >
                    Voltar ao Login
                  </button>
                </div>
              ) : (
                <form onSubmit={handleForgotPassword} className="auth-form">
                  <p className="auth-form-description">
                    Digite seu e-mail cadastrado e enviaremos um link para redefinir sua senha.
                  </p>
                  {error && <div className="auth-error">{error}</div>}
                  
                  <div className="auth-form-group">
                    <label htmlFor="forgot-email">E-mail</label>
                    <input
                      type="email"
                      id="forgot-email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="seu@email.com"
                      required
                      disabled={loading}
                    />
                  </div>

                  <button type="submit" className="auth-submit-button" disabled={loading}>
                    {loading ? 'Enviando...' : 'Enviar Email de Recuperação'}
                  </button>
                </form>
              )}
            </div>
          ) : activeTab === 'login' ? (
            <form onSubmit={handleLogin} className="auth-form">
              <h2 className="auth-form-title">Entrar na sua conta</h2>
              {error && <div className="auth-error">{error}</div>}
              
              <div className="auth-form-group">
                <label htmlFor="login-email">E-mail</label>
                <input
                  type="email"
                  id="login-email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  required
                  disabled={loading}
                />
              </div>

              <div className="auth-form-group">
                <label htmlFor="login-password">Senha</label>
                <input
                  type="password"
                  id="login-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Sua senha"
                  required
                  disabled={loading}
                />
              </div>

              <button 
                type="button"
                className="auth-forgot-password-link"
                onClick={() => setShowForgotPassword(true)}
                disabled={loading}
              >
                Esqueceu sua senha?
              </button>

              <button type="submit" className="auth-submit-button" disabled={loading}>
                {loading ? 'Entrando...' : 'Entrar'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleSignup} className="auth-form">
              <h2 className="auth-form-title">Criar nova conta</h2>
              {error && <div className="auth-error">{error}</div>}
              
              <div className="auth-form-group">
                <label htmlFor="signup-email">E-mail</label>
                <input
                  type="email"
                  id="signup-email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  required
                  disabled={loading}
                />
              </div>

              <div className="auth-form-group">
                <label htmlFor="signup-password">Senha</label>
                <input
                  type="password"
                  id="signup-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  required
                  disabled={loading}
                />
              </div>

              <div className="auth-form-group">
                <label htmlFor="signup-confirm-password">Confirmar Senha</label>
                <input
                  type="password"
                  id="signup-confirm-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Digite a senha novamente"
                  required
                  disabled={loading}
                />
              </div>

              <button type="submit" className="auth-submit-button" disabled={loading}>
                {loading ? 'Criando conta...' : 'Criar Conta'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

