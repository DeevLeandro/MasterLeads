import { useMemo, useState } from 'react'
import { MessageCircle, Trash2, ChevronLeft, ChevronRight } from 'lucide-react'
import { StatusBadge } from '../ui/StatusBadge'
import { formatPhone, formatDate, todayISO } from '../../utils/formatters'
import { STATUS_FECHADOS } from '../../utils/constants'
import { whatsappLink, buildMessage, defaultKind } from '../../services/whatsappService'

const PAGE_SIZES = [25, 50, 100]

export function LeadTable({ leads, store, onOpen, onDelete }) {
  const today = todayISO()
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)

  const totalPages = Math.max(1, Math.ceil(leads.length / pageSize))
  const current = Math.min(page, totalPages)
  const start = (current - 1) * pageSize
  const slice = useMemo(() => leads.slice(start, start + pageSize), [leads, start, pageSize])

  function changeSize(e) {
    setPageSize(Number(e.target.value))
    setPage(1)
  }

  return (
    <>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Cliente</th>
              <th>Telefone</th>
              <th>Operadora</th>
              <th>Interesse</th>
              {/* Coluna Vendedor removida */}
              <th>Status</th>
              <th>Próx. contato</th>
              <th aria-label="Ações" />
            </tr>
          </thead>
          <tbody>
            {slice.map((l) => {
              const late = l.proximoContato && l.proximoContato < today && !STATUS_FECHADOS.includes(l.status)
              const link = whatsappLink(l.telefone, buildMessage(defaultKind(l), l, store))
              return (
                <tr key={l.id} onClick={() => onOpen(l.id)}>
                  <td><strong>{l.nome}</strong><small>{l.cidade}</small></td>
                  <td>{formatPhone(l.telefone)}</td>
                  <td>{l.operadora}</td>
                  <td>{l.interesse}</td>
                  {/* Célula Vendedor removida */}
                  <td><StatusBadge status={l.status} /></td>
                  <td className={late ? 'late' : ''}>{formatDate(l.proximoContato)}{late && <small>Atrasado</small>}</td>
                  <td>
                    <div className="row" style={{ gap: 4, justifyContent: 'center' }}>
                      {link && (
                        <a className="icon-btn wa" href={link} target="_blank" rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()} aria-label={`Abrir WhatsApp de ${l.nome}`}>
                          <MessageCircle size={18} />
                        </a>
                      )}
                      <button
                        className="icon-btn danger"
                        title={`Excluir ${l.nome}`}
                        aria-label={`Excluir ${l.nome}`}
                        onClick={(e) => { e.stopPropagation(); onDelete?.(l) }}
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="pagination">
        <div className="pagination-info">
          Mostrando {leads.length === 0 ? 0 : start + 1}–{Math.min(start + pageSize, leads.length)} de {leads.length}
        </div>
        <div className="pagination-controls">
          <select value={pageSize} onChange={changeSize} aria-label="Itens por página">
            {PAGE_SIZES.map((s) => <option key={s} value={s}>{s} / página</option>)}
          </select>
          <button className="btn btn-ghost" disabled={current <= 1} onClick={() => setPage(current - 1)} aria-label="Página anterior">
            <ChevronLeft size={16} />
          </button>
          <span className="page-num">{current} / {totalPages}</span>
          <button className="btn btn-ghost" disabled={current >= totalPages} onClick={() => setPage(current + 1)} aria-label="Próxima página">
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </>
  )
}