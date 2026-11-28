import { read, write, remove, genId, assertOk } from './storageService'
import { normalizePhone } from '../utils/formatters'
import { COMMERCIAL_NAME, STORE_CITY, STORE_STATE } from '../utils/constants'

// Migração: registros antigos tinham { nome, responsavel, cidade, estado, whatsapp, vendedores[] }
// Novos registros representam um VENDEDOR: { id, nome, cidade, estado, whatsapp }
// IMPORTANTE: o id NUNCA muda, então os leads em store:${id}:leads permanecem acessíveis.
function migrateOldStore(s) {
  if (!s || s.__migrated) return s
  return {
    id: s.id,
    nome: (s.responsavel || s.nome || 'Vendedor').trim(),
    cidade: s.cidade || STORE_CITY,
    estado: s.estado || STORE_STATE,
    whatsapp: s.whatsapp || '',
    empresa: COMMERCIAL_NAME,
    criadoEm: s.criadoEm || new Date().toISOString(),
    __migrated: true,
  }
}

export const listStores = () => {
  const v = read('stores', [])
  if (!Array.isArray(v)) return []
  const migrated = v.map(migrateOldStore)
  if (JSON.stringify(migrated) !== JSON.stringify(v)) {
    try { write('stores', migrated) } catch { /* não bloqueia leitura */ }
  }
  return migrated
}

export const getActiveStoreId = () => read('activeStoreId', null)

export function setActiveStoreId(id) {
  if (id) assertOk(write('activeStoreId', id))
  else remove('activeStoreId')
}

const clean = (d) => ({
  nome: (d.nome || '').trim(),
  cidade: (d.cidade || STORE_CITY).trim(),
  estado: d.estado || STORE_STATE,
  whatsapp: normalizePhone(d.whatsapp || ''),
})

export function createStore(data) {
  const vendedor = {
    id: genId('vd'),
    ...clean(data),
    empresa: COMMERCIAL_NAME,
    criadoEm: new Date().toISOString(),
  }
  assertOk(write('stores', [...listStores(), vendedor]))
  return vendedor
}

export function updateStore(id, data) {
  const all = listStores()
  const i = all.findIndex((s) => s.id === id)
  if (i < 0) throw new Error('Vendedor não encontrado.')
  
  const oldWhatsapp = all[i].whatsapp
  const newWhatsapp = normalizePhone(data.whatsapp || '')

  // Se o vendedor mudou o número de WhatsApp, reseta o bloqueio de envio.
  // Isso permite que ele use a cota completa do novo número.
  if (oldWhatsapp !== newWhatsapp) {
    remove(`store:${id}:waWindow`)
  }

  all[i] = { ...all[i], ...clean(data), atualizadoEm: new Date().toISOString() }
  assertOk(write('stores', all))
  return all[i]
}