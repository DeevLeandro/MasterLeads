import { read, write } from './storageService'
import { listLeads } from './leadService'
import { slug } from '../utils/formatters'
import { format } from 'date-fns'

const lastKey = (storeId) => `store:${storeId}:lastBackup`
export const getLastBackup = (storeId) => read(lastKey(storeId), null)

export function buildBackup(store) {
  return {
    app: 'MASTER LEADS',
    schema: 2,
    exportedAt: new Date().toISOString(),
    vendedor: store,
    leads: listLeads(store.id),
  }
}

export function downloadBackup(store) {
  const blob = new Blob([JSON.stringify(buildBackup(store), null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `masterleads-timcamboriu-${slug(store.nome)}-${format(new Date(), 'yyyyMMdd-HHmm')}.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
  write(lastKey(store.id), new Date().toISOString())
}