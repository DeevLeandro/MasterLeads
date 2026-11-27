const PREFIX = 'masterleads:v1:'

export function storageAvailable() {
  try {
    const k = PREFIX + '__test'
    localStorage.setItem(k, '1')
    localStorage.removeItem(k)
    return true
  } catch {
    return false
  }
}

export function read(key, fallback = null) {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw === null ? fallback : JSON.parse(raw)
  } catch (err) {
    console.error('[storage] leitura falhou:', key, err)
    return fallback
  }
}

export function write(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
    return { ok: true }
  } catch (err) {
    console.error('[storage] gravação falhou:', key, err)
    const full = err?.name === 'QuotaExceededError'
    return {
      ok: false,
      error: full
        ? 'O armazenamento do navegador está cheio. Faça um backup e libere espaço.'
        : 'Não foi possível salvar. Verifique se o navegador permite armazenamento local (modo anônimo bloqueia).',
    }
  }
}

export function remove(key) {
  try {
    localStorage.removeItem(PREFIX + key)
  } catch (err) {
    console.error('[storage] remoção falhou:', key, err)
  }
}

export function genId(prefix) {
  const rnd = globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID().replace(/-/g, '').slice(0, 12)
    : Math.random().toString(36).slice(2, 14)
  return `${prefix}_${rnd}`
}

export function assertOk(result) {
  if (!result.ok) throw new Error(result.error)
}