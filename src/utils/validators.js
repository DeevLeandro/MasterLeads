import { normalizePhone, toWhatsAppNumber } from './formatters'

export function isValidPhone(v) {
  const n = normalizePhone(v)
  return n.length === 10 || n.length === 11
}

export function validateVendedor(d) {
  const e = {}
  if (!d.nome?.trim() || d.nome.trim().length < 2) e.nome = 'Informe seu nome completo.'
  if (!d.cidade?.trim()) e.cidade = 'Informe a cidade.'
  if (!d.estado) e.estado = 'Selecione o estado.'
  return e
}

export function validateLead(d, leads = [], ignoreId = null) {
  const e = {}
  if (!d.nome?.trim() || d.nome.trim().length < 2) e.nome = 'Informe o nome do cliente.'
  if (!isValidPhone(d.telefone)) {
    e.telefone = 'Informe o telefone com DDD. Ex.: (47) 99999-9999.'
  } else {
    const dup = leads.find((l) => l.id !== ignoreId && toWhatsAppNumber(l.telefone) === toWhatsAppNumber(d.telefone))
    if (dup) e.telefone = `Este telefone já está cadastrado para ${dup.nome}.`
  }
  if (d.valorAtual !== '' && d.valorAtual !== null) {
    const n = Number(String(d.valorAtual).replace(',', '.'))
    if (isNaN(n) || n < 0) e.valorAtual = 'Informe um valor válido.'
  }
  return e
}