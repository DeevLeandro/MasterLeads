import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Upload, TrendingUp, Users, MessageCircle, AlertTriangle,
  Target, CalendarClock, ArrowRight, PieChart, BarChart3,
  ShieldAlert, Download
} from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { useLeads } from '../hooks/useLeads'
import { STATUS_LEAD, STATUS_FECHADOS, COMMERCIAL_NAME } from '../utils/constants'
import { todayISO } from '../utils/formatters'
import { getTodayTasks, completeStep } from '../services/cadenceService'
import { whatsappLink } from '../services/whatsappService'
import { getLastBackup, downloadBackup } from '../services/backupService'
import { useToast } from '../components/ui/Toast'
import { differenceInDays, parseISO, subDays } from 'date-fns'

function KPI({ icon: Icon, label, value, tone = 'blue' }) {
  return (
    <div className={`kpi kpi-${tone}`}>
      <div className="kpi-icon"><Icon size={20} /></div>
      <div>
        <small>{label}</small>
        <strong>{value}</strong>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { activeStore: store } = useStore()
  const { leads } = useLeads(store.id)
  const toast = useToast()
  const today = todayISO()
  const [tasks, setTasks] = useState(() => getTodayTasks(store.id))
  
  // Filtro de período (Hoje, 7 dias, 30 dias, 90 dias)
  const [period, setPeriod] = useState('30')
  
  const filteredLeads = useMemo(() => {
    if (period === 'hoje') {
      return leads.filter(l => (l.atualizadoEm || '').startsWith(today))
    }
    if (period !== 'todos') {
      const daysAgo = subDays(new Date(), Number(period))
      return leads.filter(l => new Date(l.criadoEm) >= daysAgo)
    }
    return leads
  }, [leads, period, today])

  // Lógica do Alerta de Backup
  const lastBackup = getLastBackup(store.id)
  const daysSinceBackup = lastBackup ? differenceInDays(new Date(), parseISO(lastBackup)) : null
  const showBackupAlert = leads.length > 0 && (daysSinceBackup === null || daysSinceBackup >= 7)

  const total = filteredLeads.length
  const porStatus = STATUS_LEAD.reduce((a, s) => ({ ...a, [s]: filteredLeads.filter((l) => l.status === s).length }), {})
  const abertos = filteredLeads.filter((l) => !STATUS_FECHADOS.includes(l.status)).length
  const convertidos = porStatus['Convertido'] || 0
  const taxaConv = total ? ((convertidos / total) * 100).toFixed(1).replace('.', ',') : '0,0'
  
  const atrasados = filteredLeads.filter((l) => l.proximoContato && l.proximoContato < today && !STATUS_FECHADOS.includes(l.status))
  const hoje = filteredLeads.filter((l) => l.proximoContato === today && !STATUS_FECHADOS.includes(l.status))
  
  const porOrigem = filteredLeads.reduce((a, l) => { a[l.origem] = (a[l.origem] || 0) + 1; return a }, {})
  const maxOrigem = Math.max(1, ...Object.values(porOrigem))

  const handleComplete = (task) => {
    completeStep(store.id, task.leadId, task.stepIdx)
    setTasks(getTodayTasks(store.id))
  }

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      
      <header className="page-head" style={{ marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ fontSize: '1.8rem', color: '#0F172A' }}>Dashboard</h1>
          <p className="muted">{store.nome}</p>
        </div>
        
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          {/* Filtro de Período */}
          <select 
            value={period} 
            onChange={e => setPeriod(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#fff', fontWeight: 600, color: '#475569' }}
          >
            <option value="hoje">Hoje</option>
            <option value="7">Últimos 7 dias</option>
            <option value="30">Últimos 30 dias</option>
            <option value="90">Últimos 90 dias</option>
            <option value="todos">Todo o período</option>
          </select>

          <Link className="btn btn-primary" to="/importar">
            <Upload size={16} /> Importar
          </Link>
        </div>
      </header>

      {showBackupAlert && (
        <div className="notice notice-warn" style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
          <ShieldAlert size={24} color="#B45309" />
          <div style={{ flex: 1 }}>
            <strong style={{ display: 'block', color: '#78350F', fontSize: '1rem' }}>Alerta de Segurança de Dados</strong>
            <span style={{ fontSize: '.9rem', color: '#92400E' }}>
              {daysSinceBackup === null 
                ? 'Você ainda não fez nenhum backup dos seus dados.' 
                : `Já se passaram ${daysSinceBackup} dias desde o seu último backup.`} 
              {' '}Se o navegador apagar o cache, você perde tudo.
            </span>
          </div>
          <button className="btn btn-primary" style={{ background: '#B45309', border: 'none' }} onClick={() => { downloadBackup(store); toast.success('Backup baixado.'); }}>
            <Download size={15} /> Fazer Backup Agora
          </button>
        </div>
      )}

      <div className="kpis">
        <KPI icon={Users}         label="Total de leads"      value={total}              tone="blue" />
        <KPI icon={Target}        label="Em aberto"           value={abertos}            tone="amber" />
        <KPI icon={TrendingUp}    label="Taxa de conversão"   value={`${taxaConv}%`}     tone="green" />
        <KPI icon={MessageCircle} label="Convertidos"         value={convertidos}        tone="green" />
        <KPI icon={AlertTriangle} label="Retornos atrasados"  value={atrasados.length}   tone={atrasados.length ? 'red' : 'gray'} />
        <KPI icon={CalendarClock} label="Retornos hoje"       value={hoje.length}        tone="blue" />
      </div>

      <div className="dash-grid">
        <div className="card pad">
          <h3><PieChart size={18} /> Funil de vendas</h3>
          <ul className="funnel">
            {STATUS_LEAD.map((s) => {
              const n = porStatus[s] || 0
              const pct = total ? (n / total) * 100 : 0
              return (
                <li key={s}>
                  <div className="funnel-row"><span>{s}</span><strong>{n}</strong></div>
                  <div className="funnel-bar"><div style={{ width: `${pct}%` }} /></div>
                </li>
              )
            })}
          </ul>
        </div>
        <div className="card pad">
          <h3><BarChart3 size={18} /> Origem dos leads</h3>
          {Object.keys(porOrigem).length === 0 ? <p className="muted">Nenhum lead cadastrado ainda.</p> : (
            <ul className="origem-bars">
              {Object.entries(porOrigem).sort((a, b) => b[1] - a[1]).map(([orig, n]) => (
                <li key={orig}>
                  <div className="origem-row"><span>{orig}</span><strong>{n}</strong></div>
                  <div className="origem-bar"><div style={{ width: `${(n / maxOrigem) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card pad" style={{ border: '2px solid #1677FF', marginBottom: 16 }}>
        <h3 style={{ color: 'var(--blue)', marginBottom: 16 }}> Missões de Hoje (Cadência Automática)</h3>
        {tasks.length === 0 ? (
          <p className="muted">Nenhuma tarefa pendente. Você está em dia! 🏆</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {tasks.slice(0, 8).map((task, i) => {
              const lead = leads.find((l) => l.id === task.leadId)
              if (!lead) return null
              return (
                <li key={i} style={{ padding: '10px 0', borderBottom: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', gap: 12 }}>
                  <input type="checkbox" onChange={() => handleComplete(task)} style={{ width: 18, height: 18, cursor: 'pointer' }} />
                  <div style={{ flex: 1 }}>
                    <strong>{lead.nome}</strong>
                    <small className="muted" style={{ display: 'block', fontSize: '.78rem' }}>{task.label} · agendado para {task.date}</small>
                  </div>
                  <a className="btn btn-wa" href={whatsappLink(lead.telefone, `Olá ${lead.nome.split(' ')[0]}! Passando pra saber como estão as coisas.`)} target="_blank" rel="noopener noreferrer">
                    <MessageCircle size={15} /> WhatsApp
                  </a>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {atrasados.length > 0 && (
        <div className="notice notice-warn">
          <AlertTriangle size={18} />
          <span><strong>{atrasados.length}</strong> lead(s) com retorno atrasado. Priorize hoje!</span>
          <Link className="btn" to="/follow-ups">Ver follow-ups</Link>
        </div>
      )}
    </div>
  )
}