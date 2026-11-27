import { useState } from 'react'
import { MessageCircle, Copy, Pencil, Trash2, CalendarClock } from 'lucide-react'
import { StatusBadge } from '../ui/StatusBadge'
import { Field } from '../ui/Field'
import { useToast } from '../ui/Toast'
import { STATUS_LEAD } from '../../utils/constants'
import { formatPhone, formatCurrency, formatDate, formatDateTime } from '../../utils/formatters'
import { MESSAGE_KINDS, buildMessage, defaultKind, whatsappLink, copyToClipboard } from '../../services/whatsappService'
import { WhatsAppGuidelines, registerWhatsAppOpen } from './WhatsAppGuidelines'

export function LeadDetail({ lead, store, actions, onEdit, onDelete }) {
  const toast = useToast()
  const [kind, setKind] = useState(() => defaultKind(lead))
  const [custom, setCustom] = useState(null)
  const [note, setNote] = useState('')
  const [date, setDate] = useState(lead.proximoContato || '')

  const message = custom ?? buildMessage(kind, lead, store)
  const link = whatsappLink(lead.telefone, message)

  const check = (r, okText) => (r.ok ? okText && toast.success(okText) : toast.error(r.error))

  async function copy() {
    const ok = await copyToClipboard(message)
    if (ok) toast.success('Mensagem copiada.')
    else toast.error('Não foi possível copiar. Selecione o texto e copie manualmente.')
  }

  function openWhatsApp(e) {
    if (!link) { e.preventDefault(); return }
    // Contabiliza o envio (proteção anti-ban). Não bloqueia o clique.
    registerWhatsAppOpen(store.id)
  }

  return (
    <div className="detail">
      <div className="detail-top">
        <div>
          <h3>{lead.nome}</h3>
          <p className="muted">{formatPhone(lead.telefone)} · {lead.cidade || 'Cidade não informada'}</p>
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
        <div><dt>Vendedor</dt><dd>{lead.vendedor || '—'}</dd></div>
        <div><dt>Cadastrado em</dt><dd>{formatDate(lead.criadoEm)}</dd></div>
        <div><dt>Status</dt><dd><StatusBadge status={lead.status} /></dd></div>
      </dl>
      {lead.observacoes && <p className="obs">{lead.observacoes}</p>}

      <div className="panel-row">
        <Field label="Alterar status">
          <select value={lead.status} onChange={(e) => check(actions.update(lead.id, { status: e.target.value }), 'Status atualizado.')}>
            {STATUS_LEAD.map((s) => <option key={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="Agendar retorno">
          <div className="row">
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            <button className="btn" onClick={() => check(actions.update(lead.id, { proximoContato: date }), date ? 'Retorno agendado.' : 'Retorno removido.')}>
              <CalendarClock size={15} /> Salvar
            </button>
          </div>
        </Field>
      </div>

      <section className="box">
        <h4>WhatsApp</h4>
        <Field label="Tipo de mensagem">
          <select value={kind} onChange={(e) => { setKind(e.target.value); setCustom(null) }}>
            {MESSAGE_KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
          </select>
        </Field>
        <Field label="Mensagem (você pode editar antes de enviar)">
          <textarea rows={5} value={message} onChange={(e) => setCustom(e.target.value)} />
        </Field>
        <div className="row">
          <a
            className="btn btn-wa"
            href={link || undefined}
            target="_blank"
            rel="noopener noreferrer"
            onClick={openWhatsApp}
          >
            <MessageCircle size={16} /> Abrir WhatsApp
          </a>
          <button className="btn" onClick={copy}><Copy size={15} /> Copiar mensagem</button>
        </div>
        <small className="hint">
          A mensagem não é enviada sozinha: o WhatsApp abre com o texto pronto e você revisa e envia.
          <br />
          <strong>Dica:</strong> peça para o cliente <em>salvar seu número</em> antes de responder. Isso protege sua conta.
        </small>
      </section>

      <WhatsAppGuidelines storeId={store.id} />

      <section className="box">
        <h4>Anotações</h4>
        <div className="row">
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Registrar o que foi conversado" aria-label="Nova anotação" />
          <button className="btn btn-primary" disabled={!note.trim()}
            onClick={() => { const r = actions.addNote(lead.id, note); check(r, 'Anotação registrada.'); if (r.ok) setNote('') }}>
            Adicionar
          </button>
        </div>
        {(lead.notas || []).length === 0 ? <p className="muted">Nenhuma anotação ainda.</p> : (
          <ul className="notes">
            {lead.notas.map((n) => <li key={n.id}><small>{formatDateTime(n.criadaEm)}</small>{n.texto}</li>)}
          </ul>
        )}
      </section>
    </div>
  )
}