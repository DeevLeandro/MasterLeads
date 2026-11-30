import { useState } from 'react'
import { Target, TrendingUp, CheckCircle2, Trophy, Save } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { useLeads } from '../hooks/useLeads'
import { read, write } from '../services/storageService'
import { useToast } from '../components/ui/Toast'
import { todayISO } from '../utils/formatters'

export default function Metas() {
  const { activeStore: store } = useStore()
  const { leads } = useLeads(store.id)
  const toast = useToast()
  
  const goalKey = `store:${store.id}:goals`
  const [goals, setGoals] = useState(() => read(goalKey, { dailyContacts: 20, monthlySales: 10 }))
  
  // Contagem real baseada no banco de dados
  const today = todayISO()
  const monthPrefix = today.slice(0, 7) // YYYY-MM
  
  const contactsToday = leads.filter(l => (l.atualizadoEm || '').startsWith(today)).length
  const salesThisMonth = leads.filter(l => l.status === 'Convertido' && (l.atualizadoEm || '').startsWith(monthPrefix)).length
  
  const pctDaily = Math.min(100, Math.round((contactsToday / goals.dailyContacts) * 100)) || 0
  const pctMonthly = Math.min(100, Math.round((salesThisMonth / goals.monthlySales) * 100)) || 0

  function saveGoals(e) {
    e.preventDefault()
    write(goalKey, goals)
    toast.success('Metas atualizadas com sucesso!')
  }

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <header className="page-head" style={{ marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: '1.8rem', color: '#0F172A', display: 'flex', alignItems: 'center', gap: 8 }}>
            Minhas Metas
          </h1>
          <p className="muted">Defina seus objetivos e acompanhe sua performance diária.</p>
        </div>
      </header>

      <div className="dash-grid">
        {/* Card Meta Diária */}
        <div className="card pad" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <h3 style={{ color: '#1E293B', marginBottom: 20 }}>Meta Diária (Contatos)</h3>
          
          <div style={{ width: 140, height: 140, borderRadius: '50%', background: `conic-gradient(#1677FF ${pctDaily}%, #E2E8F0 0)`, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
            <div style={{ width: 110, height: 110, borderRadius: '50%', background: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <strong style={{ fontSize: '1.8rem', color: '#1677FF' }}>{pctDaily}%</strong>
            </div>
          </div>
          
          <p style={{ fontSize: '1.1rem', fontWeight: 600, color: '#334155', margin: 0 }}>{contactsToday} de {goals.dailyContacts}</p>
          <small className="muted" style={{ marginTop: 4 }}>Leads trabalhados hoje</small>
        </div>

        {/* Card Meta Mensal */}
        <div className="card pad" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <h3 style={{ color: '#1E293B', marginBottom: 20 }}>Meta Mensal (Vendas)</h3>
          
          <div style={{ width: 140, height: 140, borderRadius: '50%', background: `conic-gradient(#16A34A ${pctMonthly}%, #E2E8F0 0)`, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
            <div style={{ width: 110, height: 110, borderRadius: '50%', background: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <strong style={{ fontSize: '1.8rem', color: '#16A34A' }}>{pctMonthly}%</strong>
            </div>
          </div>
          
          <p style={{ fontSize: '1.1rem', fontWeight: 600, color: '#334155', margin: 0 }}>{salesThisMonth} de {goals.monthlySales}</p>
          <small className="muted" style={{ marginTop: 4 }}>Vendas fechadas no mês</small>
        </div>
      </div>

      <div className="card pad" style={{ marginTop: 24 }}>
        <h3>Configurar Objetivos</h3>
        <form onSubmit={saveGoals} className="row" style={{ alignItems: 'flex-end', gap: 16, marginTop: 16 }}>
          <label style={{ flex: 1 }}>
            <span style={{ display: 'block', fontWeight: 600, fontSize: '.85rem', marginBottom: 6 }}>Contatos por dia (Meta)</span>
            <input 
              type="number" 
              value={goals.dailyContacts} 
              onChange={e => setGoals({ ...goals, dailyContacts: Number(e.target.value) })} 
              style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #CBD5E1' }}
            />
          </label>
          <label style={{ flex: 1 }}>
            <span style={{ display: 'block', fontWeight: 600, fontSize: '.85rem', marginBottom: 6 }}>Vendas por mês (Meta)</span>
            <input 
              type="number" 
              value={goals.monthlySales} 
              onChange={e => setGoals({ ...goals, monthlySales: Number(e.target.value) })} 
              style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #CBD5E1' }}
            />
          </label>
          <button className="btn btn-primary" type="submit" style={{ padding: '10px 20px' }}>
            <Save size={16} /> Salvar
          </button>
        </form>
      </div>
    </div>
  )
}