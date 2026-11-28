import { useState } from 'react'
import { Download, UploadCloud, AlertTriangle, CheckCircle2 } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { useLeads } from '../hooks/useLeads'
import { useToast } from '../components/ui/Toast'
import { StoreForm } from '../components/forms/StoreForm'
import { formatDateTime } from '../utils/formatters'
import { COMMERCIAL_NAME } from '../utils/constants'
import { downloadBackup, getLastBackup, restoreBackup } from '../services/backupService'

export default function Configuracoes() {
  const { activeStore: store, update } = useStore()
  const { refresh } = useLeads(store.id)
  const toast = useToast()
  const last = getLastBackup(store.id)
  const [restoring, setRestoring] = useState(false)

  function save(data) {
    try { update(store.id, data); toast.success('Perfil atualizado.') } catch (err) { toast.error(err.message) }
  }

  function handleImportBackup(e) {
    const file = e.target.files?.[0]
    if (!file) return

    if (!window.confirm('Atenção: Isso substituirá TODOS os leads atuais pelos dados do arquivo. Deseja continuar?')) {
      e.target.value = ''
      return
    }

    setRestoring(true)
    const reader = new FileReader()
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target.result)
        const count = restoreBackup(store.id, json)
        refresh()
        toast.success(`Backup restaurado! ${count} leads recuperados.`)
      } catch (err) {
        toast.error(err.message || 'Erro ao ler o arquivo de backup.')
      } finally {
        setRestoring(false)
        e.target.value = ''
      }
    }
    reader.readAsText(file)
  }

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <header className="page-head">
        <div>
          <h1 style={{ fontSize: '1.8rem', color: '#0F172A' }}>Configurações</h1>
          <p className="muted">Seu perfil de vendedor · Identidade: {COMMERCIAL_NAME}</p>
        </div>
      </header>

      <div className="card pad" style={{ marginBottom: 20 }}>
        <h3>Meu perfil de vendedor</h3>
        <StoreForm initial={store} submitLabel="Salvar perfil" onSubmit={save} />
      </div>

      <div className="card pad" style={{ border: '2px solid #F59E0B', background: '#FFFBEB' }}>
        <h3 style={{ color: '#78350F', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
          <AlertTriangle size={20} /> Backup e Migração de Dados
        </h3>
        <p className="muted" style={{ color: '#92400E', marginBottom: 16 }}>
          Como o sistema salva os dados dentro deste navegador, você precisa exportar o backup para não perder nada e conseguir usar em outro computador.
        </p>
        
        <div style={{ background: '#fff', borderRadius: 8, padding: 16, border: '1px solid #FCD34D', marginBottom: 16 }}>
          <p style={{ margin: '0 0 4px 0', fontWeight: 600, color: '#92400E' }}>Último backup realizado:</p>
          <p style={{ margin: 0, fontSize: '1.2rem', color: '#B45309' }}>
            {last ? formatDateTime(last) : 'Nunca feito'}
          </p>
        </div>

        <div className="row" style={{ gap: 12 }}>
          <button 
            className="btn btn-primary" 
            onClick={() => { downloadBackup(store); toast.success('Backup baixado!') }}
            style={{ flex: 1 }}
          >
            <Download size={16} /> Exportar Backup (Salvar dados)
          </button>

          <label className="btn" style={{ flex: 1, borderColor: '#F59E0B', color: '#B45309', background: '#FEF3C7', cursor: 'pointer' }}>
            <UploadCloud size={16} /> {restoring ? 'Restaurando...' : 'Importar Backup (Puxar dados)'}
            <input type="file" accept=".json" onChange={handleImportBackup} style={{ display: 'none' }} disabled={restoring} />
          </label>
        </div>
        
        <p style={{ marginTop: 12, fontSize: '.8rem', color: '#92400E', display: 'flex', alignItems: 'center', gap: 6 }}>
          <CheckCircle2 size={14} /> Dica: Faça o download do arquivo JSON e envie para você mesmo por WhatsApp ou salve no Google Drive.
        </p>
      </div>
    </div>
  )
}