import { Download } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { useToast } from '../components/ui/Toast'
import { StoreForm } from '../components/forms/StoreForm'
import { downloadBackup, getLastBackup } from '../services/backupService'
import { formatDateTime } from '../utils/formatters'
import { COMMERCIAL_NAME } from '../utils/constants'

export default function Configuracoes() {
  const { activeStore: store, update } = useStore()
  const toast = useToast()
  const last = getLastBackup(store.id)

  function save(data) {
    try { update(store.id, data); toast.success('Perfil atualizado.') } catch (err) { toast.error(err.message) }
  }

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Configurações</h1>
          <p className="muted">Seu perfil de vendedor · Identidade comercial: {COMMERCIAL_NAME}</p>
        </div>
      </header>
      <div className="card pad">
        <h3>Meu perfil de vendedor</h3>
        <StoreForm initial={store} submitLabel="Salvar perfil" onSubmit={save} />
      </div>
      <div className="card pad">
        <h3>Backup</h3>
        <p className="muted">Baixe uma cópia dos dados deste vendedor. Último backup: {last ? formatDateTime(last) : 'nunca'}.</p>
        <button className="btn" onClick={() => { downloadBackup(store); toast.success('Backup baixado.') }}>
          <Download size={15} /> Exportar backup JSON
        </button>
      </div>
    </>
  )
}