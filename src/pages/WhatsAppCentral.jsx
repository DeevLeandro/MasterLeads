import { useMemo, useState, useEffect } from 'react'
import { MessageCircle, AlertTriangle, Copy, ShieldAlert, CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { useLeads } from '../hooks/useLeads'
import { useToast } from '../components/ui/Toast'
import { getQuota, canSend, registerSend } from '../services/whatsappGuard'
import {
  whatsappLink, buildMessage, defaultKind, copyToClipboard,
} from '../services/whatsappService'
import { formatPhone } from '../utils/formatters'
import { STATUS_FECHADOS } from '../utils/constants'

const PAGE_SIZE = 20

export default function WhatsAppCentral() {
  const { activeStore: store } = useStore()
  const { leads } = useLeads(store.id)
  const toast = useToast()
  const [quota, setQuota] = useState(() => getQuota(store.id))
  const [page, setPage] = useState(1)
  const [, setTick] = useState(0)

  // Atualiza a cota em tempo real
  useEffect(() => {
    const timer = setInterval(() => {
      setQuota(getQuota(store.id))
      setTick((t) => t + 1)
    }, 3000)
    return () => clearInterval(timer)
  }, [store.id])

  const queue = useMemo(
    () =>
      leads
        .filter((l) => !STATUS_FECHADOS.includes(l.status))
        .sort((a, b) => (b.proximoContato || '').localeCompare(a.proximoContato || '')),
    [leads]
  )

  const totalPages = Math.max(1, Math.ceil(queue.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const start = (currentPage - 1) * PAGE_SIZE
  const paginatedQueue = queue.slice(start, start + PAGE_SIZE)

  function open(lead) {
    const gate = canSend(store.id)
    if (!gate.ok) return toast.error(gate.reason)

    const m = buildMessage(defaultKind(lead), lead, store)
    const link = whatsappLink(lead.telefone, m)
    if (!link) return toast.error('Telefone inválido.')

    registerSend(store.id)
    setQuota(getQuota(store.id))
    window.open(link, '_blank', 'noopener')
  }

  async function copy(lead) {
    const gate = canSend(store.id)
    if (!gate.ok) return toast.error(gate.reason)

    const m = buildMessage(defaultKind(lead), lead, store)
    if (await copyToClipboard(m)) {
      registerSend(store.id)
      setQuota(getQuota(store.id))
      toast.success('Mensagem copiada. Lembre de enviar!')
    }
  }

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Central WhatsApp</h1>
          <p className="muted">Fila organizada para você abordar com segurança.</p>
        </div>
      </header>

      <div className={`notice ${quota.blocked ? 'notice-danger' : quota.remaining <= 5 ? 'notice-warn' : 'notice-ok'}`}>
        {quota.blocked ? <AlertTriangle size={18} /> : <CheckCircle2 size={18} />}
        <span>
          <strong>{quota.used} / {quota.limit}</strong> mensagens usadas.{' '}
          {quota.blocked
            ? 'Limite atingido — retome amanhã para não ser banido.'
            : `Restam ${quota.remaining} mensagens disponíveis.`}
        </span>
      </div>

      <div className="card">
        <div style={{ overflowX: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Telefone</th>
                <th>Interesse</th>
                <th>Retorno</th>
                <th style={{ textAlign: 'center' }}>Ação</th>
              </tr>
            </thead>
            <tbody>
              {paginatedQueue.map((l) => (
                <tr key={l.id}>
                  <td><strong>{l.nome}</strong><small>{l.cidade}</small></td>
                  <td>{formatPhone(l.telefone)}</td>
                  <td>{l.interesse}</td>
                  <td>{l.proximoContato ? l.proximoContato.split('-').reverse().join('/') : '—'}</td>
                  <td>
                    <div className="row" style={{ gap: 6, justifyContent: 'center' }}>
                      <button
                        className="btn btn-wa"
                        style={{ padding: '6px 12px', fontSize: '.8rem' }}
                        disabled={quota.blocked}
                        onClick={() => open(l)}
                      >
                        <MessageCircle size={15} /> Enviar
                      </button>
                      <button 
                        className="btn" 
                        style={{ padding: '6px 10px', fontSize: '.8rem' }}
                        disabled={quota.blocked} 
                        onClick={() => copy(l)}
                      >
                        <Copy size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Paginação */}
        {totalPages > 1 && (
          <div style={{ 
            padding: '12px 20px', background: '#F8FAFC', borderTop: '1px solid #E2E8F0',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between'
          }}>
            <span style={{ fontSize: '.8rem', color: '#64748B' }}>
              Mostrando {start + 1}–{Math.min(start + PAGE_SIZE, queue.length)} de {queue.length} leads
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
              <span style={{ fontSize: '.85rem', fontWeight: 600, color: '#334155', margin: '0 8px' }}>
                Página {currentPage} de {totalPages}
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
      </div>

      <div className="card pad" style={{ marginTop: 16, background: '#FFFBEB' }}>
        <p style={{ margin: 0, fontSize: '.85rem', color: '#78350F' }}>
          <ShieldAlert size={16} style={{ display: 'inline', marginRight: 6 }} />
          <strong>Proteção ativa:</strong> Copiar mensagem também consome cota. Isso evita banimentos causados por envios manuais sem controle.
        </p>
      </div>
    </>
  )
}