import { useState, useEffect } from 'react'
import { BarChart3, Calendar, TrendingUp } from 'lucide-react'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { db } from '../../firebase'

interface DailyUsage {
  day: string
  value: number
}

interface PeakHour {
  hour: string
  users: number
}

interface UsageFrequencyData {
  dailyUsage: DailyUsage[]
  peakHours: PeakHour[]
  activeUsersToday: number
  activeUsersWeek: number
  activeUsersMonth: number
  weekChange: number
}

const defaultData: UsageFrequencyData = {
  dailyUsage: [
    { day: 'Seg', value: 0 },
    { day: 'Ter', value: 0 },
    { day: 'Qua', value: 0 },
    { day: 'Qui', value: 0 },
    { day: 'Sex', value: 0 },
    { day: 'Sáb', value: 0 },
    { day: 'Dom', value: 0 }
  ],
  peakHours: [
    { hour: '08:00', users: 0 },
    { hour: '10:00', users: 0 },
    { hour: '12:00', users: 0 },
    { hour: '14:00', users: 0 },
    { hour: '16:00', users: 0 },
    { hour: '18:00', users: 0 },
    { hour: '20:00', users: 0 }
  ],
  activeUsersToday: 0,
  activeUsersWeek: 0,
  activeUsersMonth: 0,
  weekChange: 0
}

export default function UsageFrequency() {
  const [usageData, setUsageData] = useState<UsageFrequencyData>(defaultData)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadUsageFrequency = async () => {
      try {
        const usageRef = doc(db, 'usageFrequency', 'general')
        const usageSnap = await getDoc(usageRef)

        if (usageSnap.exists()) {
          const data = usageSnap.data() as Partial<UsageFrequencyData>
          setUsageData({
            ...defaultData,
            ...data,
            dailyUsage: data.dailyUsage || defaultData.dailyUsage,
            peakHours: data.peakHours || defaultData.peakHours
          })
        } else {
          // Se não existir, cria com valores zerados
          await setDoc(usageRef, defaultData)
          setUsageData(defaultData)
        }
      } catch (error) {
        console.error('Erro ao carregar frequência de uso:', error)
        setUsageData(defaultData)
      } finally {
        setLoading(false)
      }
    }

    loadUsageFrequency()
  }, [])

  const formatNumber = (value: number): string => {
    if (value >= 1000) {
      return (value / 1000).toFixed(1) + 'K'
    }
    return value.toLocaleString('pt-BR')
  }

  const formatChange = (value: number): string => {
    if (value === 0) return '0%'
    const sign = value > 0 ? '+' : ''
    return `${sign}${value.toFixed(1)}%`
  }

  // Calcula a porcentagem para cada dia baseado no valor máximo
  const maxDailyValue = usageData.dailyUsage.length > 0 && Math.max(...usageData.dailyUsage.map(d => d.value)) > 0
    ? Math.max(...usageData.dailyUsage.map(d => d.value))
    : 1

  const dailyUsageWithPercentage = usageData.dailyUsage.map(item => ({
    ...item,
    percentage: maxDailyValue > 0 ? (item.value / maxDailyValue) * 100 : 0
  }))

  // Calcula a porcentagem para horários de pico
  const maxPeakValue = usageData.peakHours.length > 0 && Math.max(...usageData.peakHours.map(p => p.users)) > 0
    ? Math.max(...usageData.peakHours.map(p => p.users))
    : 1

  if (loading) {
    return (
      <div className="usage-frequency-section">
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          Carregando frequência de uso...
        </div>
      </div>
    )
  }

  return (
    <div className="usage-frequency-section">
      <div className="section-header">
        <h2 className="section-title">Frequência de Uso</h2>
        <div className="usage-stats">
          <div className="usage-stat">
            <TrendingUp size={20} />
            <span>{formatChange(usageData.weekChange)} esta semana</span>
          </div>
        </div>
      </div>

      <div className="usage-grid">
        <div className="usage-card">
          <div className="usage-card-header">
            <BarChart3 size={24} />
            <h3>Uso Diário</h3>
          </div>
          <div className="usage-bars">
            {dailyUsageWithPercentage.map((item, index) => (
              <div key={index} className="usage-bar-container">
                <div className="usage-bar-wrapper">
                  <div
                    className="usage-bar"
                    style={{ height: `${item.percentage}%` }}
                    title={`${item.value} usuários`}
                  >
                    <span className="usage-bar-value">{item.value}</span>
                  </div>
                </div>
                <span className="usage-bar-label">{item.day}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="usage-card">
          <div className="usage-card-header">
            <Calendar size={24} />
            <h3>Horários de Pico</h3>
          </div>
          <div className="peak-hours-list">
            {usageData.peakHours.map((peak, index) => {
              const percentage = maxPeakValue > 0 ? (peak.users / maxPeakValue) * 100 : 0
              
              return (
                <div key={index} className="peak-hour-item">
                  <div className="peak-hour-time">{peak.hour}</div>
                  <div className="peak-hour-bar-container">
                    <div
                      className="peak-hour-bar"
                      style={{ width: `${percentage}%` }}
                    >
                      <span className="peak-hour-value">{peak.users} usuários</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <div className="usage-summary">
        <div className="summary-card">
          <div className="summary-value">{formatNumber(usageData.activeUsersToday)}</div>
          <div className="summary-label">Usuários Ativos Hoje</div>
        </div>
        <div className="summary-card">
          <div className="summary-value">{formatNumber(usageData.activeUsersWeek)}</div>
          <div className="summary-label">Usuários Ativos Esta Semana</div>
        </div>
        <div className="summary-card">
          <div className="summary-value">{formatNumber(usageData.activeUsersMonth)}</div>
          <div className="summary-label">Usuários Ativos Este Mês</div>
        </div>
      </div>
    </div>
  )
}

