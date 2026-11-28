import { MessageCircle, Trash2, Flame, Snowflake, AlertTriangle } from 'lucide-react'
import { StatusBadge } from '../ui/StatusBadge'
import { formatPhone, formatDate, formatCurrency, todayISO } from '../../utils/formatters'
import { STATUS_FECHADOS } from '../../utils/constants'
import { whatsappLink, buildMessage, defaultKind } from '../../services/whatsappService'

function getLeadTemp(l, today) {
  if (STATUS_FECHADOS.includes(l.status)) return null
  if (l.proximoContato && l.proximoContato < today) return 'late'
  if (!l.atualizadoEm) return 'cold'
  const dias = Math.floor((Date.now() - new Date(l.atualizadoEm).getTime()) / 86400000)
  if (dias >= 7) return 'cold'
  if (l.interesse === 'Portabilidade' || l.interesse === 'Aparelho + plano') return 'hot'
  return 'warm'
}

export function LeadTable({ leads, store, onOpen, onDelete, selectedIds, onSelect, onSelectAll }) {
  const today = todayISO()
  const allSelected = leads.length > 0 && selectedIds.length === leads.length

  return (
    <div style={{ overflowX: 'auto' }}>
      <table className="table" style={{ margin: 0 }}>
        <thead>
          <tr style={{ background: '#F8FAFC' }}>
            <th style={{ width: 40, paddingLeft: 20 }}>
              <input 
                type="checkbox" 
                checked={allSelected} 
                onChange={(e) => onSelectAll(e.target.checked ? leads.map(l => l.id) : [])}
                style={{ cursor: 'pointer', width: 16, height: 16 }}
              />
            </th>
            <th style={{ width: 40 }}></th>
            <th>Cliente</th>
            <th>Telefone</th>
            <th>Operadora</th>
            <th>Interesse</th>
            <th>Status</th>
            <th>Próx. contato</th>
            <th aria-label="Ações" style={{ paddingRight: 20 }} />
          </tr>
        </thead>
        <tbody>
          {leads.map((l) => {
            const late = l.proximoContato && l.proximoContato < today && !STATUS_FECHADOS.includes(l.status)
            const link = whatsappLink(l.telefone, buildMessage(defaultKind(l), l, store))
            const temp = getLeadTemp(l, today)
            const isSelected = selectedIds.includes(l.id)

            return (
              <tr 
                key={l.id} 
                onClick={() => onOpen(l.id)} 
                style={{ borderBottom: '1px solid #F1F5F9', cursor: 'pointer', background: isSelected ? '#EFF6FF' : 'transparent' }}
              >
                <td style={{ textAlign: 'center', paddingLeft: 20 }} onClick={(e) => e.stopPropagation()}>
                  <input 
                    type="checkbox" 
                    checked={isSelected} 
                    onChange={(e) => onSelect(l.id, e.target.checked)}
                    style={{ cursor: 'pointer', width: 16, height: 16 }}
                  />
                </td>
                <td style={{ textAlign: 'center' }}>
                  {temp === 'hot' && <Flame size={16} style={{ color: '#DC2626' }} title="Lead quente" />}
                  {temp === 'warm' && <div style={{ width: 10, height: 10, background: '#F59E0B', borderRadius: '50%', margin: '0 auto' }} title="Lead morno" />}
                  {temp === 'cold' && <Snowflake size={16} style={{ color: '#0284C7' }} title="Lead frio" />}
                  {temp === 'late' && <AlertTriangle size={16} style={{ color: '#DC2626' }} title="Atrasado" />}
                </td>
                <td>
                  <strong style={{ color: '#1E293B' }}>{l.nome}</strong>
                  <small style={{ display: 'block', color: '#64748B', fontSize: '.75rem' }}>{l.cidade}</small>
                </td>
                <td>{formatPhone(l.telefone)}</td>
                <td>{l.operadora}</td>
                <td>{l.interesse}</td>
                <td><StatusBadge status={l.status} /></td>
                <td className={late ? 'late' : ''} style={{ color: late ? '#DC2626' : '#475569', fontWeight: 600 }}>
                  {formatDate(l.proximoContato)}
                </td>
                <td style={{ paddingRight: 20 }}>
                  <div className="row" style={{ gap: 4, justifyContent: 'center' }}>
                    {link && (
                      <a className="icon-btn wa" href={link} target="_blank" rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}>
                        <MessageCircle size={18} />
                      </a>
                    )}
                    <button className="icon-btn danger" onClick={(e) => { e.stopPropagation(); onDelete?.(l) }}>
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
  )
}