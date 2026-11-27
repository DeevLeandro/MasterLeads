import { useState } from 'react'
import { Field } from '../ui/Field'
import { UFS, STORE_CITY, STORE_STATE, COMMERCIAL_NAME } from '../../utils/constants'
import { formatPhone } from '../../utils/formatters'

export function StoreForm({ initial, submitLabel, onSubmit, onCancel }) {
  const [f, setF] = useState(() => ({
    nome: initial?.nome || '',
    cidade: initial?.cidade || STORE_CITY,
    estado: initial?.estado || STORE_STATE,
    whatsapp: initial?.whatsapp ? formatPhone(initial.whatsapp) : '',
  }))
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))

  async function submit(e) {
    e.preventDefault()
    const errs = {}
    if (!f.nome?.trim() || f.nome.trim().length < 2) errs.nome = 'Informe seu nome completo.'
    if (!f.cidade?.trim()) errs.cidade = 'Informe a cidade.'
    if (!f.estado) errs.estado = 'Selecione o estado.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setBusy(true)
    try { await onSubmit(f) } finally { setBusy(false) }
  }

  return (
    <form className="form-grid" onSubmit={submit} noValidate>
      <Field label="Nome completo do vendedor" required error={errors.nome} className="span2">
        <input value={f.nome} onChange={set('nome')} placeholder="Ex.: Leandro Cardozo" autoFocus />
      </Field>
      <Field label="Cidade" required error={errors.cidade}>
        <input value={f.cidade} onChange={set('cidade')} />
      </Field>
      <Field label="Estado" required error={errors.estado}>
        <select value={f.estado} onChange={set('estado')}>
          {UFS.map((u) => <option key={u}>{u}</option>)}
        </select>
      </Field>
      <Field label="WhatsApp de atendimento (opcional)" className="span2" hint={`Sua identidade comercial será sempre "${COMMERCIAL_NAME}".`}>
        <input value={f.whatsapp} onChange={set('whatsapp')} inputMode="tel" placeholder="(47) 99999-9999" />
      </Field>
      <div className="actions span2">
        {onCancel && <button type="button" className="btn" onClick={onCancel}>Voltar</button>}
        <button className="btn btn-primary" disabled={busy}>{submitLabel}</button>
      </div>
    </form>
  )
}