import { read, write } from './storageService'
import { listLeads, persist as persistLeads } from './leadService'
import { slug } from '../utils/formatters'
import { format } from 'date-fns'

const lastKey = (storeId) => `store:${storeId}:lastBackup`
const cadenceKey = (storeId) => `store:${storeId}:cadence`

export const getLastBackup = (storeId) => read(lastKey(storeId), null)

// Gera o objeto completo do backup
export function buildBackup(store) {
  return {
    app: 'MASTER LEADS',
    schema: 2,
    exportedAt: new Date().toISOString(),
    vendedor: store,
    leads: listLeads(store.id),
    cadences: read(cadenceKey(store.id), []), // Incluindo follow-ups
    sentCount: read(`store:${store.id}:waWindow`, { count: 0 }).count // Opcional para auditoria
  }
}

export function downloadBackup(store) {
  const blob = new Blob([JSON.stringify(buildBackup(store), null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `masterleads-backup-${slug(store.nome)}-${format(new Date(), 'yyyyMMdd-HHmm')}.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
  write(lastKey(store.id), new Date().toISOString())
}

/**
 * Restaura um backup.
 * mode = 'substituir' | 'mesclar'
 */
export function restoreBackup(storeId, jsonData, mode = 'substituir') {
  if (!jsonData || jsonData.app !== 'MASTER LEADS' || !jsonData.leads || !Array.isArray(jsonData.leads)) {
    throw new Error('Arquivo inválido ou não pertence ao MASTER LEADS.')
  }

  const currentLeads = mode === 'mesclar' ? listLeads(storeId) : []
  const currentCadences = mode === 'mesclar' ? read(cadenceKey(storeId), []) : []
  
  // Para mesclar, usamos um Set de telefones para não duplicar
  const existingPhones = new Set(currentLeads.map(l => l.telefone))
  
  let importedCount = 0
  let skippedCount = 0

  const newLeads = [...currentLeads]
  const newCadences = [...currentCadences]

  jsonData.leads.forEach(lead => {
    if (mode === 'mesclar' && existingPhones.has(lead.telefone)) {
      skippedCount++
      return // Pula se já existe
    }
    
    // Adiciona o lead
    newLeads.unshift(lead)
    existingPhones.add(lead.telefone)
    importedCount++

    // Recupera a cadência vinculada a esse lead (se existir no backup)
    if (jsonData.cadences) {
      const cadence = jsonData.cadences.find(c => c.leadId === lead.id)
      if (cadence) {
        // Se for mesclar, precisamos garantir que a cadência use o ID do lead.
        newCadences.push(cadence)
      }
    }
  })

  // Salva no banco de dados
  persistLeads(storeId, newLeads)
  write(cadenceKey(storeId), newCadences)
  write(lastKey(storeId), new Date().toISOString())

  return { imported: importedCount, skipped: skippedCount }
}