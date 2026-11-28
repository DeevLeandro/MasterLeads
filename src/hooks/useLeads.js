import { useCallback, useState } from 'react'
import { 
  listLeads, createLead, updateLead, deleteLead, deleteAllLeads, addNote, 
  bulkUpdateLeads, bulkDeleteLeads 
} from '../services/leadService'

export function useLeads(storeId) {
  const [leads, setLeads] = useState(() => listLeads(storeId))
  const refresh = useCallback(() => setLeads(listLeads(storeId)), [storeId])

  const run = useCallback(
    (fn) => {
      try {
        const data = fn()
        refresh()
        return { ok: true, data }
      } catch (err) {
        return { ok: false, error: err.message }
      }
    },
    [storeId, refresh],
  )

  return {
    leads,
    refresh,
    create: (d) => run(() => createLead(storeId, d)),
    update: (id, patch) => run(() => updateLead(storeId, id, patch)),
    remove: (id) => run(() => deleteLead(storeId, id)),
    removeAll: () => run(() => deleteAllLeads(storeId)),
    addNote: (id, texto) => run(() => addNote(storeId, id, texto)),
    bulkUpdate: (ids, patch) => run(() => bulkUpdateLeads(storeId, ids, patch)),
    bulkRemove: (ids) => run(() => bulkDeleteLeads(storeId, ids)),
  }
}