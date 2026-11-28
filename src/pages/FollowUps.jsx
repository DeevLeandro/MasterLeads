import { useMemo, useState } from 'react'
import { CalendarClock, AlertTriangle, CheckCircle2, MessageCircle, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useStore } from '../context/StoreContext'
import { useLeads } from '../hooks/useLeads'
import { useToast } from '../components/ui/Toast'
import { StatusBadge } from '../components/ui/StatusBadge'
import { formatDate, todayISO, formatPhone, formatCurrency } from '../utils/formatters'
import { STATUS_FECHADOS } from '../utils/constants'
import { whatsappLink, buildMessage, defaultKind } from '../services/whatsappService'

const PAGE_SIZE = 15

function SectionCard({ title, subtitle, icon: Icon, items, tone, store, onUpdateStatus }) {
  const [page, setPage] = useState(1)
  const borderColors = { red: '#FCA5A5', blue: '#93C5FD', gray: '#E2E8F0' }
  const bgColors = { red: '#FEF2F2', blue: '#EFF6FF', gray: '#F8FAFC' }
  const iconColors = { red: '#DC2626', blue: '#1677FF', gray: '#64748B' }

  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const start = (currentPage - 1) * PAGE_SIZE
  const paginatedItems = items.slice(start, start + PAGE_SIZE)

  // Se o filtro mudar e a página atual ficar vazia, volta pra 1
  if (page > totalPages) setPage(1)

  return (
    <div style={{ 
      background: '#fff', borderRadius: 12, border: '1px solid #E2E8F0', 
      overflow: 'hidden', marginBottom: 24, boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)'
    }}>
      <div style={{ 
        padding: '16px 20px', borderBottom: '1px solid #E2E8F0', background: bgColors[tone],
        borderLeft: `4px solid ${borderColors[tone]}`, display: 'flex',
        alignItems: 'center', justifyContent: 'space-between'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ 
            background: '#fff', padding: 8, borderRadius: 8, 
            color: iconColors[tone], boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
          }}>
            <Icon size={20} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#1E293B' }}>{title}</h3>
            <p style={{ margin: 0, fontSize: '.85rem', color: '#64748B' }}>{subtitle}</p>
          </div>
        </div>
        <span style={{ 
          background: '#fff', border: '1px solid #E2E8F0', 
          padding: '4px 12px', borderRadius: 20, fontSize: '.85rem', fontWeight: 700, color: '#334155'
        }}>
          {items.length} leads
        </span>
      </div>

      {items.length === 0 ? (
        <div style={{ padding: 32, textAlign: 'center', color: '#94A3B8' }}>
          <CheckCircle2 size={32} style={{ opacity: 0.5, marginBottom: 8 }} />
          <p style={{ margin: 0 }}>Tudo limpo por aqui. Nenhuma pendência!</p>
        </div>
      ) : (
        <>
          <div style={{ overflowX: 'auto' }}>
            <table className="table" style={{ margin: 0 }}>
              <thead>
                <tr style={{ background: '#F8FAFC' }}>
                  <th style={{ paddingLeft: 20 }}>Cliente</th>
                  <th>Telefone</th>
                  <th>Valor Atual</th>
                  <th>Status</th>
                  <th>Alvo/Data</th>
                  <th style={{ textAlign: 'right', paddingRight: 20 }}>Ações Rápidas</th>
                </tr>
              </thead>
              <tbody>
                {paginatedItems.map((l) => {
                  const waMsg = buildMessage(defaultKind(l), l, store)
                  const waLink = whatsappLink(l.telefone, waMsg)
                  return (
                    <tr key={l.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td style={{ paddingLeft: 20 }}>
                        <strong style={{ color: '#1E293B' }}>{l.nome}</strong>
                        <small style={{ display: 'block', color: '#64748B', fontSize: '.75rem' }}>{l.interesse}</small>
                      </td>
                      <td>{formatPhone(l.telefone)}</td>
                      <td><span style={{ fontWeight: 600, color: '#16A34A' }}>{formatCurrency(l.valorAtual)}</span></td>
                      <td><StatusBadge status={l.status} /></td>
                      <td style={{ color: tone === 'red' ? '#DC2626' : '#475569', fontWeight: 600 }}>
                        {formatDate(l._targetDate)}
                      </td>
                      <td style={{ textAlign: 'right', paddingRight: 20 }}>
                        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                          <button 
                            className="btn" 
                            title="Marcar como Em Atendimento"
                            style={{ padding: '6px 10px', fontSize: '.75rem' }}
                            onClick={() => onUpdateStatus(l.id, 'Em atendimento')}
                          >
                            Atender
                          </button>
                          <a className="btn btn-wa" href={waLink} target="_blank" rel="noreferrer" style={{ padding: '6px 10px', fontSize: '.75rem' }}>
                            <MessageCircle size={14} /> Chamar
                          </a>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Paginação Interna */}
          {totalPages > 1 && (
            <div style={{ 
              padding: '12px 20px', background: '#F8FAFC', borderTop: '1px solid #E2E8F0',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between'
            }}>
              <span style={{ fontSize: '.8rem', color: '#64748B' }}>
                Mostrando {start + 1}–{Math.min(start + PAGE_SIZE, items.length)} de {items.length}
              </span>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <button 
                  className="btn btn-ghost" 
                  disabled={currentPage <= 1} 
                  onClick={() => setPage(currentPage - 1)}
                  style={{ padding: '4px 8px' }}
                >
                  <ChevronLeft size={16} />
                </button>
                <span style={{ fontSize: '.85rem', fontWeight: 600, color: '#334155' }}>
                  {currentPage} / {totalPages}
                </span>
                <button 
                  className="btn btn-ghost" 
                  disabled={currentPage >= totalPages} 
                  onClick={() => setPage(currentPage + 1)}
                  style={{ padding: '4px 8px' }}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default function FollowUps() {
  const { activeStore: store } = useStore()
  const { leads, update } = useLeads(store.id)
  const toast = useToast()
  const today = todayISO()

  const { atrasados, hoje, futuros } = useMemo(() => {
    const abertos = leads.filter((l) => !STATUS_FECHADOS.includes(l.status))

    const getTargetDate = (l) => {
      if (l.proximoContato) return l.proximoContato
      if (l.status === 'Novo') return l.criadoEm.slice(0, 10)
      return ''
    }

    const withDate = abertos.map(l => ({ ...l, _targetDate: getTargetDate(l) })).filter(l => l._targetDate)

    return {
      atrasados: withDate
        .filter((l) => l._targetDate < today)
        .sort((a, b) => a._targetDate.localeCompare(b._targetDate)),
      hoje: withDate.filter((l) => l._targetDate === today),
      futuros: withDate
        .filter((l) => l._targetDate > today)
        .sort((a, b) => a._targetDate.localeCompare(b._targetDate)),
    }
  }, [leads, today])

  function handleQuickUpdate(id, newStatus) {
    const r = update(id, { status: newStatus })
    if (r.ok) toast.success(`Status alterado para ${newStatus}.`)
    else toast.error(r.error)
  }

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto' }}>
      <header className="page-head" style={{ marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: '1.8rem', color: '#0F172A' }}>Agenda de Follow-ups</h1>
          <p className="muted">Sua central de comando. Nenhum lead fica esquecido aqui.</p>
        </div>
        <Link to="/whatsapp" className="btn btn-primary">
          Central WhatsApp <ArrowRight size={16} />
        </Link>
      </header>

      <SectionCard 
        title="Atrasados (Prioridade Máxima)" 
        subtitle="Leads sem contato há mais tempo do que deveriam. Resolva agora."
        icon={AlertTriangle} 
        items={atrasados} 
        tone="red" 
        store={store}
        onUpdateStatus={handleQuickUpdate}
      />
      
      <SectionCard 
        title="Para Hoje" 
        subtitle="Sua meta diária. Se criar um lead hoje, ele cai aqui automaticamente."
        icon={CalendarClock} 
        items={hoje} 
        tone="blue" 
        store={store}
        onUpdateStatus={handleQuickUpdate}
      />
      
      <SectionCard 
        title="Próximos Dias" 
        subtitle="Sua agenda futura. Mantenha o pipeline cheio."
        icon={CheckCircle2} 
        items={futuros} 
        tone="gray" 
        store={store}
        onUpdateStatus={handleQuickUpdate}
      />
    </div>
  )
}