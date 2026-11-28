import { useState, useEffect } from 'react'
import { Field } from '../ui/Field'
import { OPERADORAS, INTERESSES, ORIGENS, STATUS_LEAD } from '../../utils/constants'
import { validateLead } from '../../utils/validators'
import { formatPhone, normalizePhone, cleanLeadName } from '../../utils/formatters'
import { detectOperadora } from '../../utils/operadoraDetector'

export function LeadForm({ lead, leads, store, onSubmit, onCancel }) {
  const vendedorPadrao = store?.nome || ''
  const [f, setF] = useState(() => ({
    nome: lead?.nome || '',
    telefone: lead?.telefone ? formatPhone(lead.telefone) : '',
    cidade: lead ? lead.cidade : (store?.cidade || 'Camboriú'),
    operadora: lead?.operadora || 'Não informado',
    valorAtual: lead?.valorAtual ?? '',
    consumo: lead?.consumo || '',
    interesse: lead?.interesse || 'Plano de telefonia',
    origem: lead?.origem || 'Atendimento na loja',
    vendedor: lead ? (lead.vendedor || vendedorPadrao) : vendedorPadrao,
    status: lead?.status || 'Novo',
    motivoPerda: lead?.motivoPerda || '',
    observacoes: lead?.observacoes || '',
    proximoContato: lead?.proximoContato || '',
  }))
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [autoDetected, setAutoDetected] = useState(false)
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))

  useEffect(() => {
    const tel = normalizePhone(f.telefone)
    if (tel.length >= 10 && (!lead || !lead.operadora || lead.operadora === 'Não informado')) {
      if (f.operadora === 'Não informado') {
        const detected = detectOperadora(tel)
        if (detected && detected !== 'Não informado') {
          setF((s) => ({ ...s, operadora: detected }))
          setAutoDetected(true)
        }
      }
    }
  }, [f.telefone])

  async function submit(e) {
    e.preventDefault()
    const cleaned = { ...f, nome: cleanLeadName(f.nome) }
    const errs = validateLead(cleaned, leads, lead?.id)
    setErrors(errs)
    if (Object.keys(errs).length) return
    setBusy(true)
    await onSubmit(cleaned)
    setBusy(false)
  }

  return (
    <form className="form-grid" onSubmit={submit} noValidate>
      <Field label="Nome do cliente" required error={errors.nome}>
        <input value={f.nome} onChange={set('nome')} autoFocus placeholder="Ex.: Eduarda Maltas" />
      </Field>
      <Field label="Telefone / WhatsApp" required error={errors.telefone}>
        <input value={f.telefone} onChange={set('telefone')} inputMode="tel" placeholder="(47) 99999-9999" />
      </Field>
      <Field label="Cidade"><input value={f.cidade} onChange={set('cidade')} /></Field>
      <Field label="Operadora atual" hint={autoDetected ? 'Detectada automaticamente.' : undefined}>
        <select value={f.operadora} onChange={set('operadora')}>
          {OPERADORAS.map((o) => <option key={o}>{o}</option>)}
        </select>
      </Field>
      <Field label="Valor que paga hoje (R$, opcional)" error={errors.valorAtual}>
        <input value={f.valorAtual} onChange={set('valorAtual')} inputMode="decimal" placeholder="Ex.: 79,90" />
      </Field>
      <Field label="Consumo de internet (opcional)">
        <input value={f.consumo} onChange={set('consumo')} placeholder="Ex.: 20 GB" />
      </Field>
      <Field label="Interesse">
        <select value={f.interesse} onChange={set('interesse')}>{INTERESSES.map((o) => <option key={o}>{o}</option>)}</select>
      </Field>
      <Field label="Origem do lead">
        <select value={f.origem} onChange={set('origem')}>{ORIGENS.map((o) => <option key={o}>{o}</option>)}</select>
      </Field>
      <Field label="Vendedor responsável">
        <input value={f.vendedor} onChange={set('vendedor')} placeholder="Nome do vendedor" />
      </Field>
      <Field label="Status">
        <select value={f.status} onChange={set('status')}>{STATUS_LEAD.map((o) => <option key={o}>{o}</option>)}</select>
      </Field>
      
      {/* NOVO CAMPO: Motivo de Perda (só aparece se status = Perdido) */}
      {f.status === 'Perdido' && (
        <Field label="Motivo da perda" required>
          <select value={f.motivoPerda} onChange={set('motivoPerda')} style={{ borderColor: '#FCA5A5', background: '#FEF2F2' }}>
            <option value="">Selecione o motivo...</option>
            <option value="Preço">Preço / Muito caro</option>
            <option value="Cobertura">Problema de Cobertura/Sinal</option>
            <option value="Desistiu">Desistiu da compra</option>
            <option value="Concorrência">Fechou com a concorrência</option>
            <option value="Sem resposta">Não responde mais</option>
            <option value="Outro">Outro motivo</option>
          </select>
        </Field>
      )}

      <Field label="Próximo contato">
        <input type="date" value={f.proximoContato} onChange={set('proximoContato')} />
      </Field>
      <Field label="Observações" className="span2">
        <textarea rows={3} value={f.observacoes} onChange={set('observacoes')} />
      </Field>
      <div className="actions span2">
        <button type="button" className="btn" onClick={onCancel}>Cancelar</button>
        <button className="btn btn-primary" disabled={busy}>{lead ? 'Salvar alterações' : 'Cadastrar lead'}</button>
      </div>
    </form>
  )
}