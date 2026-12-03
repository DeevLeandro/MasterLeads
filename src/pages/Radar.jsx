import { useMemo, useState } from 'react'
import { Flame, MessageCircle, ArrowRight, TrendingUp, Trash2, Pencil } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { useLeads } from '../hooks/useLeads'
import { useToast } from '../components/ui/Toast'
import { StatusBadge } from '../components/ui/StatusBadge'
import { Modal, ConfirmDialog } from '../components/ui/Modal'
import { LeadDetail } from '../components/leads/LeadDetail'
import { LeadForm } from '../components/forms/LeadForm'
import { formatPhone, formatCurrency } from '../utils/formatters'
import { whatsappLink, buildMessage, defaultKind } from '../services/whatsappService'
import { getLeadScore } from '../utils/salesLogic'

export default function Radar() {
  const { activeStore: store } = useStore()
  const toast = useToast()
  const actions = useLeads(store.id)
  const { leads } = actions
  
  const [filter, setFilter] = useState('todos')
  const [detailId, setDetailId] = useState(null)
  const [editId, setEditId] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const topLeads = useMemo(() => {
    return leads
      .map(l => ({ ...l, _score: getLeadScore(l) }))
      .filter(l => l.status !== 'Convertido' && l.status !== 'Perdido')
      .filter(l => filter === 'todos' || l._score.color === filter)
      .sort((a, b) => b._score.score - a._score.score)
      .slice(0, 30) // Top 30 clientes prioritários
  }, [leads, filter])

  const detail = leads.find(l => l.id === detailId)
  const editing = editId ? leads.find(l => l.id === editId) : null

  function save(data) {
    const r = editing ? actions.update(editing.id, data) : actions.create(data)
    if (!r.ok) return toast.error(r.error)
    toast.success(editing ? 'Lead atualizado.' : 'Lead cadastrado.')
    setEditId(null)
    if (!editing) setDetailId(null)
  }

  function confirmDelete() {
    if (!deleteTarget) return
    const r = actions.remove(deleteTarget.id)
    if (!r.ok) return toast.error(r.error)
    toast.success('Lead excluído.')
    setDeleteTarget(null)
    if (detailId === deleteTarget.id) setDetailId(null)
  }

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto' }}>
      <header className="page-head" style={{ marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: '1.8rem', color: '#0F172A', display: 'flex', alignItems: 'center', gap: 8 }}>
            Radar de Oportunidades
          </h1>
          <p className="muted">Ação imediata: os clientes com maior probabilidade de fechar negócio hoje.</p>
        </div>
      </header>

      <div className="row" style={{ marginBottom: 20, gap: 8 }}>
        <button className={`btn ${filter === 'todos' ? 'btn-primary' : ''}`} onClick={() => setFilter('todos')}>Todos os Ativos</button>
        <button className={`btn ${filter === 'red' ? 'btn-primary' : ''}`} onClick={() => setFilter('red')}><Flame size={15} /> Prioridade Máxima</button>
        <button className={`btn ${filter === 'orange' ? 'btn-primary' : ''}`} onClick={() => setFilter('orange')}>Alta Prioridade</button>
      </div>

      {topLeads.length === 0 ? (
        <div className="card pad" style={{ textAlign: 'center', padding: 40 }}>
          <TrendingUp size={40} color="#94A3B8" style={{ marginBottom: 12 }} />
          <h3>Nenhum cliente no radar.</h3>
          <p className="muted">Você já contatou todo mundo ou os filtros estão vazios.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
          {topLeads.map(l => {
            const waLink = whatsappLink(l.telefone, buildMessage(defaultKind(l), l, store))
            return (
              <div key={l.id} className="card pad" style={{ borderLeft: `4px solid ${l._score.color === 'red' ? '#DC2626' : l._score.color === 'orange' ? '#F59E0B' : '#1677FF'}` }}>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{l.nome}</h3>
                    <p className="muted" style={{ margin: 0, fontSize: '.85rem' }}>{formatPhone(l.telefone)}</p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ 
                      fontSize: '1.4rem', fontWeight: 800, color: l._score.color === 'red' ? '#DC2626' : l._score.color === 'orange' ? '#F59E0B' : '#1677FF'
                    }}>
                      {l._score.score}
                    </span>
                    <small style={{ display: 'block', fontSize: '.65rem', fontWeight: 700, textTransform: 'uppercase' }}>SCORE</small>
                  </div>
                </div>

                <div style={{ background: '#F8FAFC', borderRadius: 8, padding: 10, marginBottom: 16, fontSize: '.8rem', color: '#475569' }}>
                  <strong>Por que priorizar?</strong><br/>
                  {l._score.reason || 'Lead com bom potencial de conversão.'}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <StatusBadge status={l.status} />
                  <span style={{ fontSize: '.85rem', fontWeight: 600, color: '#16A34A' }}>{formatCurrency(l.valorAtual)}</span>
                </div>

                <div className="row" style={{ gap: 8, flexWrap: 'nowrap' }}>
                  <a className="btn btn-wa" href={waLink} target="_blank" rel="noreferrer" style={{ flex: 1 }}>
                    <MessageCircle size={15} /> Chamar
                  </a>
                  <button className="btn" style={{ flex: 1 }} onClick={() => setDetailId(l.id)}>
                    Ver Ficha <ArrowRight size={15} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* MODAL DE DETALHES (A FICHA COMPLETA) */}
      {detail && !editing && !deleteTarget && (
        <Modal title="Ficha do Cliente" onClose={() => setDetailId(null)} wide>
          <LeadDetail 
            lead={detail} 
            store={store} 
            actions={actions} 
            onEdit={() => setEditId(detail.id)} 
            onDelete={() => setDeleteTarget(detail)} 
          />
        </Modal>
      )}

      {/* MODAL DE EDIÇÃO */}
      {editing && (
        <Modal title="Editar lead" onClose={() => setEditId(null)} wide>
          <LeadForm lead={editing} leads={leads} store={store} onSubmit={save} onCancel={() => setEditId(null)} />
        </Modal>
      )}

      {/* CONFIRMAÇÃO DE EXCLUSÃO */}
      {deleteTarget && (
        <ConfirmDialog
          title="Excluir lead"
          message={`Excluir ${deleteTarget.nome} e todas as anotações? Esta ação não pode ser desfeita.`}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  )
}