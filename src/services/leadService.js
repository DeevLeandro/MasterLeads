import { read, write, genId, assertOk } from './storageService'
import { normalizePhone, onlyDigits } from '../utils/formatters'
import { createCadence, removeCadence } from './cadenceService'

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
    motivoPerda: d.motivoPerda || '',
    observacoes: (d.observacoes || '').trim(),
    proximoContato: d.proximoContato || '',
  }
}

export function createLead(storeId, data) {
  const now = new Date().toISOString()
  const lead = { id: genId('ld'), ...clean(data), notas: [], criadoEm: now, atualizadoEm: now }
  persist(storeId, [lead, ...listLeads(storeId)])
  createCadence(storeId, lead.id)
  return lead
}

export function updateLead(storeId, id, patch, { raw = false } = {}) {
  const all = listLeads(storeId)
  const i = all.findIndex((l) => l.id === id)
  if (i < 0) throw new Error('Lead não encontrado.')
  
  const oldStatus = all[i].status
  const newStatus = patch.status

  let updatedLead = { ...all[i], ...(raw ? patch : clean({ ...all[i], ...patch })), atualizadoEm: new Date().toISOString() }
  
  // TIMELINE AUTOMÁTICA: Se o status mudou, cria uma nota
  if (newStatus && oldStatus !== newStatus) {
    const newNote = {
      id: genId('nt'),
      texto: `🤖 Status alterado: de "${oldStatus}" para "${newStatus}"`,
      criadaEm: new Date().toISOString()
    }
    updatedLead.notas = [newNote, ...(all[i].notas || [])]
  }

  all[i] = updatedLead
  persist(storeId, all)
  
  if (patch.status === 'Convertido' || patch.status === 'Perdido') {
    removeCadence(storeId, id)
  }
  
  return all[i]
}

export function bulkUpdateLeads(storeId, ids, patch) {
  const all = listLeads(storeId)
  const now = new Date().toISOString()
  
  const newAll = all.map(l => {
    if (ids.includes(l.id)) {
      const newNote = {
        id: genId('nt'),
        texto: `🤖 Ação em massa: status alterado para "${patch.status}"`,
        criadaEm: now
      }
      if (patch.status === 'Convertido' || patch.status === 'Perdido') removeCadence(storeId, l.id)
      
      return { 
        ...l, 
        ...clean({ ...l, ...patch }), 
        notas: [newNote, ...(l.notas || [])],
        atualizadoEm: now 
      }
    }
    return l
  })
  
  persist(storeId, newAll)
  return ids.length
}

export function bulkDeleteLeads(storeId, ids) {
  persist(storeId, listLeads(storeId).filter(l => !ids.includes(l.id)))
  ids.forEach(id => removeCadence(storeId, id))
  return ids.length
}

export function deleteLead(storeId, id) {
  persist(storeId, listLeads(storeId).filter((l) => l.id !== id))
  removeCadence(storeId, id)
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

export function createLeadsBulk(storeId, leadsData) {
  const now = new Date().toISOString()
  const existing = listLeads(storeId)
  const novos = leadsData.map((d) => {
    const lead = { id: genId('ld'), ...clean(d), notas: [], criadoEm: now, atualizadoEm: now }
    createCadence(storeId, lead.id)
    return lead
  })
  persist(storeId, [...novos, ...existing])
  return novos
}

export function deleteAllLeads(storeId) {
  const all = listLeads(storeId)
  persist(storeId, [])
  write(`store:${storeId}:cadence`, [])
  return all.length
}