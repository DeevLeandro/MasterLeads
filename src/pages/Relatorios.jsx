import { useMemo } from 'react'
import { Download, TrendingUp, Users, Target, CalendarClock } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { useLeads } from '../hooks/useLeads'
import { STATUS_FECHADOS } from '../utils/constants'
import { todayISO } from '../utils/formatters'

function exportCSV(name, headers, rows) {
  const lines = [headers.join(';')]
  rows.forEach((r) =>
    lines.push(r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(';'))
  )
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}

function DataCard({ title, items, total, color }) {
  const max = Math.max(1, ...items.map(i => i.value))
  return (
    <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #E2E8F0', padding: 20, boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
      <h3 style={{ margin: '0 0 16px 0', fontSize: '1.1rem', color: '#1E293B' }}>{title}</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {items.map(item => (
          <div key={item.label}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.85rem', marginBottom: 4 }}>
              <span style={{ fontWeight: 500, color: '#475569' }}>{item.label}</span>
              <span style={{ fontWeight: 700, color: '#1E293B' }}>
                {item.value} <span style={{ color: '#94A3B8', fontSize: '.75rem', fontWeight: 400 }}>({total ? ((item.value / total) * 100).toFixed(0) : 0}%)</span>
              </span>
            </div>
            <div style={{ height: 6, background: '#F1F5F9', borderRadius: 3, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${(item.value / max) * 100}%`, background: color, borderRadius: 3, transition: 'width .5s' }} />
            </div>
          </div>
        ))}
        {items.length === 0 && <p className="muted" style={{ fontSize: '.85rem' }}>Sem dados ainda.</p>}
      </div>
    </div>
  )
}

export default function Relatorios() {
  const { activeStore: store } = useStore()
  const { leads } = useLeads(store.id)
  const today = todayISO()

  const stats = useMemo(() => {
    const getGrouped = (field) => {
      const g = leads.reduce((acc, l) => {
        const k = l[field] || '—'
        acc[k] = (acc[k] || 0) + 1
        return acc
      }, {})
      return Object.entries(g).map(([label, value]) => ({ label, value })).sort((a,b) => b.value - a.value)
    }

    const ativos = leads.filter(l => !STATUS_FECHADOS.includes(l.status))
    const comRetorno = ativos.filter(l => l.proximoContato && l.proximoContato >= today)
    const convertidos = leads.filter(l => l.status === 'Convertido')

    return {
      status: getGrouped('status'),
      operadora: getGrouped('operadora'),
      origem: getGrouped('origem'),
      ativos: ativos.length,
      comRetorno: comRetorno.length,
      convertidos: convertidos.length,
      total: leads.length
    }
  }, [leads, today])

  const taxa = stats.total ? ((stats.convertidos / stats.total) * 100).toFixed(1).replace('.', ',') : '0,0'

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto' }}>
      <header className="page-head" style={{ marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: '1.8rem', color: '#0F172A' }}>Meus Resultados</h1>
          <p className="muted">Acompanhe sua performance e o volume de trabalho.</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() =>
            exportCSV(
              `relatorio-${store.nome}.csv`,
              ['Nome', 'Telefone', 'Status', 'Operadora', 'Origem', 'Interesse', 'Cidade'],
              leads.map((l) => [l.nome, l.telefone, l.status, l.operadora, l.origem, l.interesse, l.cidade])
            )
          }
        >
          <Download size={15} /> Exportar CSV
        </button>
      </header>

      {/* KPIs de Performance */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 24 }}>
        
        <div className="kpi kpi-blue">
          <div className="kpi-icon"><Users size={20} /></div>
          <div>
            <small>Total de Leads</small>
            <strong>{stats.total}</strong>
          </div>
        </div>

        <div className="kpi kpi-amber">
          <div className="kpi-icon"><Target size={20} /></div>
          <div>
            <small>Leads em Andamento</small>
            <strong>{stats.ativos}</strong>
          </div>
        </div>

        <div className="kpi kpi-gray" style={{ borderLeftColor: '#64748B' }}>
          <div className="kpi-icon" style={{ background: '#F1F5F9', color: '#64748B' }}><CalendarClock size={20} /></div>
          <div>
            <small>Retornos Agendados</small>
            <strong>{stats.comRetorno}</strong>
          </div>
        </div>

        <div className="kpi kpi-green">
          <div className="kpi-icon"><TrendingUp size={20} /></div>
          <div>
            <small>Taxa de Conversão</small>
            <strong>{taxa}%</strong>
          </div>
        </div>

      </div>

      {/* Gráficos */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
        <DataCard title="Leads por Status" items={stats.status} total={stats.total} color="#1677FF" />
        <DataCard title="Leads por Operadora" items={stats.operadora} total={stats.total} color="#DC2626" />
        <DataCard title="Origem dos Leads" items={stats.origem} total={stats.total} color="#16A34A" />
      </div>
    </div>
  )
}