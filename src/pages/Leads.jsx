import { useMemo, useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Plus, UserPlus, SearchX, Upload, Trash2, AlertTriangle, ChevronLeft, ChevronRight, CheckSquare, LayoutList, LayoutGrid } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { useLeads } from '../hooks/useLeads'
import { useToast } from '../components/ui/Toast'
import { Modal, ConfirmDialog } from '../components/ui/Modal'
import { EmptyState } from '../components/ui/EmptyState'
import { LeadForm } from '../components/forms/LeadForm'
import { LeadFilters } from '../components/leads/LeadFilters'
import { LeadTable } from '../components/leads/LeadTable'
import { LeadKanban } from '../components/leads/LeadKanban'
import { LeadDetail } from '../components/leads/LeadDetail'
import { filterLeads } from '../services/leadService'
import { STATUS_LEAD } from '../utils/constants'

const NO_FILTERS = { q: '', operadora: '', status: '', origem: '' }
const PAGE_SIZE = 25

export default function Leads() {
  const { activeStore: store } = useStore()
  const toast = useToast()
  const actions = useLeads(store.id)
  const { leads } = actions
  
  const [filters, setFilters] = useState(NO_FILTERS)
  const [page, setPage] = useState(1)
  const [viewMode, setViewMode] = useState('tabela')
  
  const [form, setForm] = useState(null)
  const [detailId, setDetailId] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [wipeOpen, setWipeOpen] = useState(false)
  const [wipeConfirm, setWipeConfirm] = useState('')
  const [wiping, setWiping] = useState(false)

  const [selectedIds, setSelectedIds] = useState([])
  const [bulkStatus, setBulkStatus] = useState('')
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false)

  const visible = useMemo(() => filterLeads(leads, filters), [leads, filters])
  
  useEffect(() => { setPage(1); setSelectedIds([]) }, [filters])

  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const start = (currentPage - 1) * PAGE_SIZE
  const paginatedLeads = visible.slice(start, start + PAGE_SIZE)

  const detail = leads.find((l) => l.id === detailId)
  const editing = form && form !== 'new' ? leads.find((l) => l.id === form) : null

  function save(data) {
    const r = editing ? actions.update(editing.id, data) : actions.create(data)
    if (!r.ok) return toast.error(r.error)
    toast.success(editing ? 'Lead atualizado.' : 'Lead cadastrado.')
    setForm(null)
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

  function handleBulkStatus() {
    if (!bulkStatus) return
    const r = actions.bulkUpdate(selectedIds, { status: bulkStatus })
    if (r.ok) {
      toast.success(`${selectedIds.length} lead(s) atualizados para ${bulkStatus}.`)
      setSelectedIds([])
      setBulkStatus('')
    }
  }

  function handleBulkDelete() {
    const r = actions.bulkRemove(selectedIds)
    if (r.ok) {
      toast.success(`${selectedIds.length} lead(s) excluídos.`)
      setSelectedIds([])
      setBulkDeleteOpen(false)
    }
  }

  const toggleSelect = (id, isChecked) => {
    setSelectedIds(prev => isChecked ? [...prev, id] : prev.filter(x => x !== id))
  }

  function updateKanbanStatus(id, status) {
    const r = actions.update(id, { status })
    if (r.ok) toast.success(`Status alterado para ${status}.`)
    else toast.error(r.error)
  }

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto', paddingBottom: selectedIds.length > 0 ? 80 : 0 }}>
      <header className="page-head" style={{ marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: '1.8rem', color: '#0F172A' }}>Gestão de Leads</h1>
          <p className="muted">{leads.length} {leads.length === 1 ? 'cliente cadastrado' : 'clientes na sua carteira'}</p>
        </div>
        <div className="row">
          <Link className="btn" to="/importar"><Upload size={16} /> Importar MAILING</Link>
          <button className="btn btn-primary" onClick={() => setForm('new')}><Plus size={16} /> Novo lead</button>
          {leads.length > 0 && (
            <button className="btn btn-danger-outline" onClick={() => setWipeOpen(true)}>
              <Trash2 size={16} /> Excluir todos
            </button>
          )}
        </div>
      </header>

      {leads.length === 0 ? (
        <div className="card">
          <EmptyState icon={UserPlus} title="Nenhum lead cadastrado" text="Cadastre o primeiro cliente ou importe uma planilha MAILING.">
            <div className="row">
              <button className="btn btn-primary" onClick={() => setForm('new')}><Plus size={16} /> Cadastrar lead</button>
              <Link className="btn" to="/importar"><Upload size={16} /> Importar MAILING</Link>
            </div>
          </EmptyState>
        </div>
      ) : (
        <div className="card" style={{ boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)', border: '1px solid #E2E8F0', borderRadius: 12, overflow: 'hidden' }}>
          
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderBottom: '1px solid #E2E8F0', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ flex: 1, minWidth: 250 }}>
              <LeadFilters filters={filters} setFilters={setFilters} />
            </div>
            
            <div style={{ display: 'flex', gap: 4, background: '#F1F5F9', padding: 4, borderRadius: 8 }}>
              <button
                onClick={() => setViewMode('tabela')}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 6, border: 'none',
                  background: viewMode === 'tabela' ? '#fff' : 'transparent',
                  color: viewMode === 'tabela' ? '#1E293B' : '#64748B',
                  fontWeight: 600, cursor: 'pointer', boxShadow: viewMode === 'tabela' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none'
                }}
              >
                <LayoutList size={16} /> Tabela
              </button>
              <button
                onClick={() => setViewMode('kanban')}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 6, border: 'none',
                  background: viewMode === 'kanban' ? '#fff' : 'transparent',
                  color: viewMode === 'kanban' ? '#1E293B' : '#64748B',
                  fontWeight: 600, cursor: 'pointer', boxShadow: viewMode === 'kanban' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none'
                }}
              >
                <LayoutGrid size={16} /> Kanban
              </button>
            </div>
          </div>
          
          {visible.length === 0 ? (
            <EmptyState icon={SearchX} title="Nenhum lead encontrado" text="Ajuste a busca ou limpe os filtros.">
              <button className="btn" onClick={() => setFilters(NO_FILTERS)}>Limpar filtros</button>
            </EmptyState>
          ) : viewMode === 'kanban' ? (
            
            <div style={{ padding: '16px 16px', overflowX: 'auto' }}>
              <LeadKanban 
                leads={visible} 
                store={store} 
                onOpen={setDetailId} 
                onUpdateStatus={updateKanbanStatus} 
              />
            </div>

          ) : (
            <>
              <LeadTable
                leads={paginatedLeads}
                store={store}
                onOpen={setDetailId}
                onDelete={(l) => setDeleteTarget(l)}
                selectedIds={selectedIds}
                onSelect={toggleSelect}
                onSelectAll={(ids) => setSelectedIds(ids)}
              />

              {totalPages > 1 && (
                <div style={{ padding: '12px 20px', background: '#F8FAFC', borderTop: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                  <span style={{ fontSize: '.8rem', color: '#64748B' }}>
                    Mostrando {start + 1}–{Math.min(start + PAGE_SIZE, visible.length)} de {visible.length} leads
                  </span>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <button className="btn btn-ghost" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)} style={{ padding: '4px 8px' }}><ChevronLeft size={16} /></button>
                    <span style={{ fontSize: '.85rem', fontWeight: 600, color: '#334155', margin: '0 8px' }}>Página {currentPage} de {totalPages}</span>
                    <button className="btn btn-ghost" disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)} style={{ padding: '4px 8px' }}><ChevronRight size={16} /></button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {selectedIds.length > 0 && viewMode === 'tabela' && (
        <div style={{
          position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)',
          background: '#1E293B', color: '#FFF', padding: '12px 24px', borderRadius: 12,
          display: 'flex', alignItems: 'center', gap: 16, boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
          zIndex: 1000, flexWrap: 'wrap', justifyContent: 'center'
        }}>
          <span style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckSquare size={18} color="#60A5FA" /> {selectedIds.length} selecionado(s)
          </span>
          <div style={{ height: 24, width: 1, background: '#475569' }}></div>
          <select 
            className="form-control" 
            value={bulkStatus} 
            onChange={(e) => setBulkStatus(e.target.value)}
            style={{ padding: '6px 12px', borderRadius: 6, color: '#1E293B', minWidth: 160 }}
          >
            <option value="">Alterar Status...</option>
            {STATUS_LEAD.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <button className="btn btn-primary" onClick={handleBulkStatus} disabled={!bulkStatus} style={{ padding: '6px 12px' }}>
            Aplicar
          </button>
          <button className="btn btn-danger" onClick={() => setBulkDeleteOpen(true)} style={{ padding: '6px 12px' }}>
            <Trash2 size={16} /> Excluir
          </button>
          <button className="btn btn-ghost" onClick={() => setSelectedIds([])} style={{ color: '#94A3B8', padding: '6px' }}>
            Cancelar
          </button>
        </div>
      )}

      {form && (
        <Modal title={editing ? 'Editar lead' : 'Novo lead'} onClose={() => setForm(null)} wide>
          <LeadForm lead={editing} leads={leads} store={store} onSubmit={save} onCancel={() => setForm(null)} />
        </Modal>
      )}

      {detail && !form && !deleteTarget && !wipeOpen && (
        <Modal title="Detalhes do lead" onClose={() => setDetailId(null)} wide>
          <LeadDetail lead={detail} store={store} actions={actions} onEdit={() => setForm(detail.id)} onDelete={() => setDeleteTarget(detail)} />
        </Modal>
      )}

      {deleteTarget && (
        <ConfirmDialog title="Excluir lead" message={`Excluir ${deleteTarget.nome} e todas as anotações?`} onConfirm={confirmDelete} onCancel={() => setDeleteTarget(null)} />
      )}

      {bulkDeleteOpen && (
        <ConfirmDialog 
          title="Excluir leads selecionados" 
          message={`Tem certeza que deseja excluir ${selectedIds.length} lead(s)? Esta ação não pode ser desfeita.`} 
          onConfirm={handleBulkDelete} 
          onCancel={() => setBulkDeleteOpen(false)} 
        />
      )}

      {wipeOpen && (
        <Modal title="Excluir TODOS os leads" onClose={() => setWipeOpen(false)}>
          <div className="notice notice-danger" style={{ marginBottom: 16 }}>
            <AlertTriangle size={18} />
            <span>Esta ação apagará <strong>{leads.length}</strong> lead(s).</span>
          </div>
          <p className="muted" style={{ marginBottom: 8 }}>Digite <strong>EXCLUIR</strong> para confirmar:</p>
          <input value={wipeConfirm} onChange={(e) => setWipeConfirm(e.target.value)} placeholder="EXCLUIR" style={{ width: '100%', padding: 10, marginBottom: 16 }} />
          <div className="actions">
            <button className="btn" onClick={() => setWipeOpen(false)}>Cancelar</button>
            <button className="btn btn-danger" onClick={() => {
               if(wipeConfirm === 'EXCLUIR'){ actions.removeAll(); setWipeOpen(false); setWipeConfirm(''); toast.success('Todos excluídos.') }
            }}>Excluir</button>
          </div>
        </Modal>
      )}
    </div>
  )
}