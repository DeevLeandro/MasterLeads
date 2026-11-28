import { read, write } from './storageService'

export const DAILY_LIMIT = 40
export const BLOCK_HOURS = 6
const COOLDOWN_MS = BLOCK_HOURS * 60 * 60 * 1000

const windowKey = (sid) => `store:${sid}:waWindow`

export function getQuota(storeId) {
  const limit = DAILY_LIMIT
  const now = Date.now()
  const windowData = read(windowKey(storeId), { startTime: 0, count: 0 })
  
  let { startTime, count } = windowData

  // ANTI-MALANDRAGEM: Se o relógio do PC voltou no tempo, bloqueia
  if (startTime > now) {
    return { 
      blocked: true, 
      reason: 'Detectamos alteração no relógio do computador. Aguarde o horário normalizar.', 
      used: count, limit, remaining: 0, timeLeft: COOLDOWN_MS 
    }
  }

  // Se já passou o tempo de bloqueio, a janela reseta automaticamente
  if (startTime > 0 && now - startTime >= COOLDOWN_MS) {
    startTime = 0
    count = 0
    write(windowKey(storeId), { startTime, count })
  }

  const remaining = Math.max(0, limit - count)
  const timeLeft = startTime > 0 ? Math.max(0, COOLDOWN_MS - (now - startTime)) : 0

  return {
    used: count,
    limit,
    remaining,
    blocked: remaining === 0 && timeLeft > 0,
    timeLeft,
    startTime,
  }
}

export function canSend(storeId) {
  const q = getQuota(storeId)
  
  if (q.blocked) {
    const h = Math.floor(q.timeLeft / (1000 * 60 * 60))
    const m = Math.floor((q.timeLeft % (1000 * 60 * 60)) / (1000 * 60))
    return { 
      ok: false, 
      reason: `Limite de ${q.limit} mensagens atingido. Aguarde ${h}h ${m}m para enviar novamente.` 
    }
  }
  return { ok: true }
}

export function registerSend(storeId) {
  const now = Date.now()
  const q = getQuota(storeId)
  
  const newCount = q.used + 1
  const newStartTime = q.startTime === 0 ? now : q.startTime

  write(windowKey(storeId), { startTime: newStartTime, count: newCount })
  return newCount
}