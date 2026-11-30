import { useState, useEffect } from 'react'
import { MessageCircle, Copy, Pencil, Trash2, CalendarClock, ShieldAlert, Zap, CheckCircle2 } from 'lucide-react'
import { StatusBadge } from '../ui/StatusBadge'
import { Field } from '../ui/Field'
import { useToast } from '../ui/Toast'
import { STATUS_LEAD } from '../../utils/constants'
import { formatPhone, formatCurrency, formatDate, formatDateTime } from '../../utils/formatters'
import { MESSAGE_KINDS, buildMessage, defaultKind, whatsappLink, copyToClipboard } from '../../services/whatsappService'
import { getQuota, canSend, registerSend, BLOCK_HOURS } from '../../services/whatsappGuard'
import { WhatsAppGuidelines } from './WhatsAppGuidelines'
import { SALES_SCRIPTS } from '../../utils/salesScripts'

export function LeadDetail({ lead, store, actions, onEdit, onDelete }) {
  const toast = useToast()
  
  // LÓGICA INTELIGENTE 1: Se a operadora não for TIM nem "Não informado", já abre como Portabilidade
  const initialKind = () => {
    if (lead.operadora && lead.operadora !== 'TIM' && lead.operadora !== 'Não informado') {
      return 'portabilidade'
    }
    return defaultKind(lead)
  }

  const [kind, setKind] = useState(initialKind)
  const [custom, setCustom] = useState(null)
  const [note, setNote] = useState('')
  const [date, setDate] = useState(lead.proximoContato || '')
  const [showScripts, setShowScripts] = useState(false)
  
  const [quota, setQuota] = useState(() => getQuota(store.id))
  const [, setTick] = useState(0)

  const message = custom ?? buildMessage(kind, lead, store)
  const link = whatsappLink(lead.telefone, message)
  const gate = canSend(store.id)

  useEffect(() => {
    const timer = setInterval(() => {
      setQuota(getQuota(store.id))
      setTick(t => t + 1)
    }, 1000)
    return () => clearInterval(timer)
  }, [store.id])

  const check = (r, okText) => (r.ok ? okText && toast.success(okText) : toast.error(r.error))

  // LÓGICA INTELIGENTE 2: Função que muda o status automaticamente após o contato
  const triggerContactStatus = () => {
    if (lead.status === 'Novo' || lead.status === 'Em atendimento') {
      actions.update(lead.id, { status: 'Aguardando retorno' })
    }
  }

  async function copy() {
    const ok = await copyToClipboard(message)
    if (ok) {
      toast.success('Mensagem copiada.')
      triggerContactStatus() // Muda o status ao copiar também
    } else {
      toast.error('Não foi possível copiar.')
    }
  }

  function openWhatsApp(e) {
    if (!gate.ok) {
      e.preventDefault()
      toast.error(gate.reason)
      return
    }
    if (!link) {
      e.preventDefault()
      return
    }
    registerSend(store.id)
    setQuota(getQuota(store.id))
    triggerContactStatus() // Muda o status ao abrir o WhatsApp
  }

  const quickSchedule = (days) => {
    const d = new Date()
    d.setDate(d.getDate() + days)
    const iso = d.toISOString().slice(0, 10)
    setDate(iso)
    check(actions.update(lead.id, { proximoContato: iso }), `Retorno agendado para daqui a ${days} dia(s).`)
  }

  const formatTimeLeft = (ms) => {
    if (ms <= 0) return ''
    const totalSec = Math.floor(ms / 1000)
    const h = Math.floor(totalSec / 3600).toString().padStart(2, '0')
    const m = Math.floor((totalSec % 3600) / 60).toString().padStart(2, '0')
    const s = (totalSec % 60).toString().padStart(2, '0')
    return `${h}:${m}:${s}`
  }

  return (
    <div className="detail">
      <div className="detail-top">
        <div>
          <h3>{lead.nome}</h3>
          <p className="muted">
            {formatPhone(lead.telefone)} · {lead.cidade || 'Cidade não informada'}
          </p>
        </div>
        <div className="row">
          <button className="btn" onClick={onEdit}><Pencil size={15} /> Editar</button>
          <button className="btn btn-danger-outline" onClick={onDelete}><Trash2 size={15} /> Excluir</button>
        </div>
      </div>

      <dl className="facts">
        <div><dt>Operadora</dt><dd>{lead.operadora}</dd></div>
        <div><dt>Paga hoje</dt><dd>{formatCurrency(lead.valorAtual)}</dd></div>
        <div><dt>Consumo</dt><dd>{lead.consumo || '—'}</dd></div>
        <div><dt>Interesse</dt><dd>{lead.interesse}</dd></div>
        <div><dt>Origem</dt><dd>{lead.origem}</dd></div>
        <div><dt>Status</dt><dd><StatusBadge status={lead.status} /></dd></div>
        {lead.status === 'Perdido' && lead.motivoPerda && (
          <div className="span2" style={{ color: '#DC2626', fontWeight: 600 }}>
            <dt>Motivo da perda</dt><dd>{lead.motivoPerda}</dd>
          </div>
        )}
      </dl>
      {lead.observacoes && <p className="obs">{lead.observacoes}</p>}

      <div className="panel-row">
        <Field label="Alterar status">
          <select
            value={lead.status}
            onChange={(e) => check(actions.update(lead.id, { status: e.target.value }), 'Status atualizado.')}
          >
            {STATUS_LEAD.map((s) => <option key={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="Agendar retorno">
          <div className="row" style={{ marginBottom: 8 }}>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ flex: 1 }} />
            <button
              className="btn"
              onClick={() => check(actions.update(lead.id, { proximoContato: date }), date ? 'Salvo.' : 'Removido.')}
            >
              <CalendarClock size={15} /> Salvar
            </button>
          </div>
          <div className="row" style={{ gap: 6 }}>
            <button className="btn" style={{ flex: 1, fontSize: '.75rem', padding: '4px' }} onClick={() => quickSchedule(1)}>Amanhã</button>
            <button className="btn" style={{ flex: 1, fontSize: '.75rem', padding: '4px' }} onClick={() => quickSchedule(3)}>+3 Dias</button>
            <button className="btn" style={{ flex: 1, fontSize: '.75rem', padding: '4px' }} onClick={() => quickSchedule(7)}>+1 Semana</button>
          </div>
        </Field>
      </div>

      <section className="box">
        <h4>WhatsApp</h4>
        <div className={`wa-quota ${quota.blocked ? 'danger' : quota.remaining <= 5 ? 'warn' : ''}`}>
          <div className="wa-quota-bar"><div style={{ width: `${(quota.used / quota.limit) * 100}%` }} /></div>
          <div className="wa-quota-info">
            <span>{quota.used} / {quota.limit} enviados</span>
            {quota.timeLeft > 0 && (
              <span className="cool"><ShieldAlert size={12} /> Bloqueio: {formatTimeLeft(quota.timeLeft)}</span>
            )}
          </div>
        </div>

        <Field label="Tipo de mensagem">
          <select value={kind} onChange={(e) => { setKind(e.target.value); setCustom(null) }}>
            {MESSAGE_KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
          </select>
        </Field>
        <Field label="Mensagem">
          <textarea rows={4} value={message} onChange={(e) => setCustom(e.target.value)} />
        </Field>
        
        <div className="row" style={{ marginBottom: 12 }}>
          <a className={`btn ${gate.ok ? 'btn-wa' : 'btn-disabled'}`} href={gate.ok ? link || undefined : undefined} target="_blank" rel="noopener noreferrer" onClick={openWhatsApp}>
            <MessageCircle size={16} /> {gate.ok ? 'Abrir WhatsApp' : 'Limite atingido'}
          </a>
          <button className="btn" onClick={copy}><Copy size={15} /> Copiar</button>
        </div>

        <button 
          className="btn" 
          style={{ width: '100%', background: '#EFF6FF', color: '#1D4ED8', borderColor: '#BFDBFE', marginTop: 4 }}
          onClick={() => setShowScripts(!showScripts)}
        >
          <Zap size={16} /> {showScripts ? 'Ocultar Scripts de Vendas' : 'Ver Scripts de Contorno de Objeção'}
        </button>

        {showScripts && (
          <div style={{ marginTop: 12, background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 8, padding: 12 }}>
            {SALES_SCRIPTS.map((script, i) => (
              <div key={i} style={{ marginBottom: 12, paddingBottom: 12, borderBottom: i < SALES_SCRIPTS.length - 1 ? '1px dashed #CBD5E1' : 'none' }}>
                <strong style={{ fontSize: '.85rem', color: '#1E293B' }}>{script.objecao}</strong>
                <p style={{ fontSize: '.8rem', color: '#475569', marginTop: 4, marginBottom: 6 }}>{script.resposta}</p>
                <button 
                  className="btn" 
                  style={{ fontSize: '.7rem', padding: '2px 8px' }} 
                  onClick={() => { copyToClipboard(script.resposta); toast.success('Script copiado!') }}
                >
                  Copiar Resposta
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <WhatsAppGuidelines />

      <section className="box">
        <h4>Timeline de Interações</h4>
        <div className="row">
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Anotar conversa..." />
          <button className="btn btn-primary" disabled={!note.trim()} onClick={() => {
            const r = actions.addNote(lead.id, note)
            check(r, 'Anotação registrada.')
            if (r.ok) setNote('')
          }}>
            Adicionar
          </button>
        </div>
        {(lead.notas || []).length === 0 ? <p className="muted">Nenhum histórico ainda.</p> : (
          <ul className="notes" style={{ marginTop: 12 }}>
            {lead.notas.map((n) => (
              <li key={n.id} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginBottom: 12 }}>
                <div style={{ background: n.texto.includes('🤖') ? '#EFF6FF' : '#F1F5F9', padding: 6, borderRadius: '50%', color: n.texto.includes('🤖') ? '#1677FF' : '#64748B' }}>
                  {n.texto.includes('🤖') ? <CheckCircle2 size={16} /> : <MessageCircle size={16} />}
                </div>
                <div style={{ flex: 1 }}>
                  <span style={{ fontSize: '.85rem', color: '#1E293B' }}>{n.texto.replace('🤖 ', '')}</span>
                  <small style={{ display: 'block', color: '#94A3B8', fontSize: '.7rem' }}>{formatDateTime(n.criadaEm)}</small>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}