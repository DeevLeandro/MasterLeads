import { read, write, genId, assertOk } from './storageService'
import { normalizePhone, onlyDigits } from '../utils/formatters'

export const leadsKey = (storeId) => `store:${storeId}:leads`

export function listLeads(storeId) {
  const v = read(leadsKey(storeId), [])
  return Array.isArray(v) ? v : []
}

const persist = (storeId, leads) => assertOk(write(leadsKey(storeId), leads))

function clean(d) {
  const valor = d.valorAtual === '' || d.valorAtual == null ? '' : Number(String(d.valorAtual).replace(',', '.'))
  return {
    nome: d.nome.trim(),
    telefone: normalizePhone(d.telefone),
    cidade: (d.cidade || '').trim(),
    operadora: d.operadora,
    valorAtual: valor,
    consumo: (d.consumo || '').trim(),
    interesse: d.interesse,
    origem: d.origem,
    vendedor: d.vendedor || '',
    status: d.status,
    observacoes: (d.observacoes || '').trim(),
    proximoContato: d.proximoContato || '',
  }
}

export function createLead(storeId, data) {
  const now = new Date().toISOString()
  const lead = { id: genId('ld'), ...clean(data), notas: [], criadoEm: now, atualizadoEm: now }
  persist(storeId, [lead, ...listLeads(storeId)])
  return lead
}

export function updateLead(storeId, id, patch, { raw = false } = {}) {
  const all = listLeads(storeId)
  const i = all.findIndex((l) => l.id === id)
  if (i < 0) throw new Error('Lead não encontrado.')
  all[i] = { ...all[i], ...(raw ? patch : clean({ ...all[i], ...patch })), atualizadoEm: new Date().toISOString() }
  persist(storeId, all)
  return all[i]
}

export function deleteLead(storeId, id) {
  persist(storeId, listLeads(storeId).filter((l) => l.id !== id))
}

export function addNote(storeId, id, texto) {
  const lead = listLeads(storeId).find((l) => l.id === id)
  if (!lead) throw new Error('Lead não encontrado.')
  const nota = { id: genId('nt'), texto: texto.trim(), criadaEm: new Date().toISOString() }
  return updateLead(storeId, id, { notas: [nota, ...(lead.notas || [])] }, { raw: true })
}

const fold = (s = '') => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function filterLeads(leads, { q = '', operadora = '', status = '', origem = '' } = {}) {
  const text = fold(q.trim())
  const digits = onlyDigits(q)
  return leads.filter((l) => {
    if (operadora && l.operadora !== operadora) return false
    if (status && l.status !== status) return false
    if (origem && l.origem !== origem) return false
    if (!text) return true
    return fold(l.nome).includes(text) || (digits.length > 0 && l.telefone.includes(digits))
  })
}
/**
 * Importação em lote — mais rápido que createLead em loop.
 * Usa UMA gravação no localStorage no final.
 */
export function createLeadsBulk(storeId, leadsData) {
  const now = new Date().toISOString()
  const existing = listLeads(storeId)
  const novos = leadsData.map((d) => ({
    id: genId('ld'),
    ...clean(d),
    notas: [],
    criadoEm: now,
    atualizadoEm: now,
  }))
  persist(storeId, [...novos, ...existing])
  return novos
}

/** Remove TODOS os leads do vendedor atual. Ação irreversível. */
export function deleteAllLeads(storeId) {
  const all = listLeads(storeId)
  persist(storeId, [])
  return all.length
}