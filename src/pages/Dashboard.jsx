import { Link } from 'react-router-dom'
import { Download, ShieldAlert, Inbox, Upload } from 'lucide-react'
import { differenceInDays, parseISO } from 'date-fns'
import { useStore } from '../context/StoreContext'
import { useLeads } from '../hooks/useLeads'
import { useToast } from '../components/ui/Toast'
import { EmptyState } from '../components/ui/EmptyState'
import { downloadBackup, getLastBackup } from '../services/backupService'
import { COMMERCIAL_NAME } from '../utils/constants'

export default function Dashboard() {
  const { activeStore: store } = useStore()
  const { leads } = useLeads(store.id)
  const toast = useToast()
  const n = (s) => leads.filter((l) => l.status === s).length
  const conv = leads.length ? ((n('Convertido') / leads.length) * 100).toFixed(1).replace('.', ',') + '%' : '—'
  const last = getLastBackup(store.id)
  const days = last ? differenceInDays(new Date(), parseISO(last)) : null
  const needsBackup = leads.length > 0 && (days === null || days >= 7)

  const cards = [
    ['Total de leads', leads.length], ['Novos', n('Novo')], ['Em atendimento', n('Em atendimento')],
    ['Aguardando retorno', n('Aguardando retorno')], ['Convertidos', n('Convertido')], ['Perdidos', n('Perdido')],
    ['Taxa de conversão', conv],
  ]

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">{COMMERCIAL_NAME} · Vendedor: {store.nome}</p>
        </div>
        <Link className="btn btn-primary" to="/importar"><Upload size={16} /> Importar MAILING</Link>
      </header>

      {needsBackup && (
        <div className="notice notice-warn">
          <ShieldAlert size={18} />
          <span>{days === null ? 'Você ainda não fez backup.' : `Último backup há ${days} dias.`} Os dados ficam só neste navegador e podem ser perdidos se ele for limpo.</span>
          <button className="btn" onClick={() => { downloadBackup(store); toast.success('Backup baixado.'); }}><Download size={15} /> Fazer backup agora</button>
        </div>
      )}

      {leads.length === 0 ? (
        <div className="card">
          <EmptyState icon={Inbox} title="Seu painel começa vazio" text="Cadastre leads manualmente ou importe uma planilha MAILING para começar.">
            <div className="row">
              <Link className="btn" to="/leads">Cadastrar primeiro lead</Link>
              <Link className="btn btn-primary" to="/importar"><Upload size={15} /> Importar MAILING</Link>
            </div>
          </EmptyState>
        </div>
      ) : (
        <div className="kpis">
          {cards.map(([label, value]) => <div className="kpi" key={label}><small>{label}</small><strong>{value}</strong></div>)}
        </div>
      )}
    </>
  )
}