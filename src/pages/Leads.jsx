import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, UserPlus, SearchX, Upload, Trash2, AlertTriangle } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { useLeads } from '../hooks/useLeads'
import { useToast } from '../components/ui/Toast'
import { Modal, ConfirmDialog } from '../components/ui/Modal'
import { EmptyState } from '../components/ui/EmptyState'
import { LeadForm } from '../components/forms/LeadForm'
import { LeadFilters } from '../components/leads/LeadFilters'
import { LeadTable } from '../components/leads/LeadTable'
import { LeadDetail } from '../components/leads/LeadDetail'
import { filterLeads } from '../services/leadService'

const NO_FILTERS = { q: '', operadora: '', status: '', origem: '' }

export default function Leads() {
  const { activeStore: store } = useStore()
  const toast = useToast()
  const actions = useLeads(store.id)
  const { leads } = actions
  const [filters, setFilters] = useState(NO_FILTERS)
  const [form, setForm] = useState(null)
  const [detailId, setDetailId] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [wipeOpen, setWipeOpen] = useState(false)
  const [wipeConfirm, setWipeConfirm] = useState('')
  const [wiping, setWiping] = useState(false)

  const visible = useMemo(() => filterLeads(leads, filters), [leads, filters])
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

  function closeWipe() {
    if (wiping) return
    setWipeOpen(false)
    setWipeConfirm('')
  }

  async function confirmWipe() {
    if (wipeConfirm.trim().toUpperCase() !== 'EXCLUIR') return
    setWiping(true)
    const r = actions.removeAll()
    setWiping(false)
    if (!r.ok) return toast.error(r.error)
    toast.success(`${r.data} lead(s) excluído(s).`)
    setWipeOpen(false)
    setWipeConfirm('')
    setDetailId(null)
    setForm(null)
    setDeleteTarget(null)
  }

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Leads</h1>
          <p className="muted">{leads.length} {leads.length === 1 ? 'cliente cadastrado' : 'clientes cadastrados'}</p>
        </div>
        <div className="row">
          <Link className="btn" to="/importar"><Upload size={16} /> Importar MAILING</Link>
          <button className="btn btn-primary" onClick={() => setForm('new')}><Plus size={16} /> Novo lead</button>
          {leads.length > 0 && (
            <button className="btn btn-danger-outline" onClick={() => setWipeOpen(true)} title="Excluir todos os leads">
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
        <div className="card">
          <LeadFilters filters={filters} setFilters={setFilters} />
          {visible.length === 0 ? (
            <EmptyState icon={SearchX} title="Nenhum lead encontrado" text="Ajuste a busca ou limpe os filtros.">
              <button className="btn" onClick={() => setFilters(NO_FILTERS)}>Limpar filtros</button>
            </EmptyState>
          ) : (
            <LeadTable
              leads={visible}
              store={store}
              onOpen={setDetailId}
              onDelete={(l) => setDeleteTarget(l)}
            />
          )}
        </div>
      )}

      {form && (
        <Modal title={editing ? 'Editar lead' : 'Novo lead'} onClose={() => setForm(null)} wide>
          <LeadForm lead={editing} leads={leads} store={store} onSubmit={save} onCancel={() => setForm(null)} />
        </Modal>
      )}

      {detail && !form && !deleteTarget && !wipeOpen && (
        <Modal title="Detalhes do lead" onClose={() => setDetailId(null)} wide>
          <LeadDetail
            lead={detail}
            store={store}
            actions={actions}
            onEdit={() => setForm(detail.id)}
            onDelete={() => setDeleteTarget(detail)}
          />
        </Modal>
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Excluir lead"
          message={`Excluir ${deleteTarget.nome} e todas as anotações? Esta ação não pode ser desfeita.`}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      {wipeOpen && (
        <Modal title="Excluir TODOS os leads" onClose={closeWipe}>
          <div className="notice notice-danger" style={{ marginBottom: 16 }}>
            <AlertTriangle size={18} />
            <span>
              Esta ação apagará <strong>{leads.length}</strong> lead(s) e <strong>não pode ser desfeita</strong>.
              Use apenas se a importação foi feita errada.
            </span>
          </div>
          <p className="muted" style={{ marginBottom: 8 }}>
            Para confirmar, digite <strong>EXCLUIR</strong> no campo abaixo:
          </p>
          <input
            value={wipeConfirm}
            onChange={(e) => setWipeConfirm(e.target.value)}
            placeholder="EXCLUIR"
            style={{ width: '100%', marginBottom: 16, padding: '10px 12px', borderRadius: 8, border: '1px solid #d0d5dd' }}
            autoFocus
          />
          <div className="actions">
            <button className="btn" onClick={closeWipe} disabled={wiping}>Cancelar</button>
            <button
              className="btn btn-danger"
              onClick={confirmWipe}
              disabled={wiping || wipeConfirm.trim().toUpperCase() !== 'EXCLUIR'}
            >
              {wiping ? 'Excluindo...' : `Excluir ${leads.length} lead(s)`}
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}