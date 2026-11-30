import { useState } from 'react'
import { MessageCircle, Phone, Calendar } from 'lucide-react'
import { STATUS_LEAD } from '../../utils/constants'
import { formatPhone, formatDate } from '../../utils/formatters'
import { getLeadScore } from '../../services/salesLogic'
import { whatsappLink, buildMessage, defaultKind } from '../../services/whatsappService'

export function LeadKanban({ leads, store, onOpen, onUpdateStatus }) {
  const [draggedId, setDraggedId] = useState(null)
  const [dragOverColumn, setDragOverColumn] = useState(null)

  const columns = STATUS_LEAD

  function handleDragStart(e, id) {
    setDraggedId(id)
    e.dataTransfer.effectAllowed = 'move'
    const img = new Image()
    img.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'
    e.dataTransfer.setDragImage(img, 0, 0)
  }

  function handleDragOver(e, status) {
    e.preventDefault()
    setDragOverColumn(status)
  }

  function handleDragLeave(e) {
    setDragOverColumn(null)
  }

  function handleDrop(e, status) {
    e.preventDefault()
    setDragOverColumn(null)
    if (!draggedId) return

    const lead = leads.find(l => l.id === draggedId)
    if (lead && lead.status !== status) {
      onUpdateStatus(lead.id, status)
    }
    setDraggedId(null)
  }

  return (
    <div style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 16, alignItems: 'flex-start', minHeight: '60vh' }}>
      {columns.map(status => {
        const colLeads = leads.filter(l => l.status === status)
        const isOver = dragOverColumn === status

        return (
          <div 
            key={status}
            onDragOver={(e) => handleDragOver(e, status)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, status)}
            style={{
              minWidth: 250,
              maxWidth: 270,
              background: isOver ? '#EFF6FF' : '#F8FAFC',
              border: `2px dashed ${isOver ? '#3B82F6' : '#E2E8F0'}`,
              borderRadius: 12,
              padding: 12,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              transition: 'all 0.2s'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 8, borderBottom: '1px solid #E2E8F0' }}>
              <strong style={{ fontSize: '.85rem', color: '#1E293B' }}>{status}</strong>
              <span style={{ background: '#E2E8F0', padding: '2px 8px', borderRadius: 12, fontSize: '.75rem', fontWeight: 700, color: '#475569' }}>
                {colLeads.length}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, overflowY: 'auto', minHeight: 100 }}>
              {colLeads.map(lead => {
                const score = getLeadScore(lead)
                const waLink = whatsappLink(lead.telefone, buildMessage(defaultKind(lead), lead, store))
                
                return (
                  <div
                    key={lead.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, lead.id)}
                    onClick={() => onOpen(lead.id)}
                    style={{
                      background: '#fff',
                      padding: 12,
                      borderRadius: 8,
                      border: '1px solid #E2E8F0',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                      cursor: 'grab',
                      opacity: draggedId === lead.id ? 0.5 : 1
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                      <strong style={{ fontSize: '.85rem', color: '#0F172A', lineHeight: 1.2 }}>{lead.nome}</strong>
                      {score.score > 0 && (
                        <span style={{ fontSize: '.7rem', fontWeight: 800, color: score.color === 'red' ? '#DC2626' : score.color === 'orange' ? '#F59E0B' : '#1677FF' }}>
                          {score.score}
                        </span>
                      )}
                    </div>

                    <div style={{ fontSize: '.75rem', color: '#64748B', display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 12 }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Phone size={12} /> {formatPhone(lead.telefone)}</span>
                      {lead.proximoContato && (
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: lead.proximoContato < new Date().toISOString().slice(0,10) ? '#DC2626' : '#475569' }}>
                          <Calendar size={12} /> Retorno: {formatDate(lead.proximoContato)}
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '.65rem', color: '#94A3B8', background: '#F1F5F9', padding: '2px 6px', borderRadius: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 110 }}>
                        {lead.interesse}
                      </span>
                      {waLink && (
                        <a href={waLink} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} style={{ color: '#16A34A' }}>
                          <MessageCircle size={16} />
                        </a>
                      )}
                    </div>
                  </div>
                )
              })}
              
              {colLeads.length === 0 && (
                <div style={{ textAlign: 'center', padding: '20px 0', color: '#94A3B8', fontSize: '.8rem' }}>
                  Solte um card aqui
                </div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}