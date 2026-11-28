import { read, write } from './storageService'
import { todayISO } from '../utils/formatters'

const cadenceKey = (storeId) => `store:${storeId}:cadence`

/**
 * Cria a cadência D+1, D+3, D+7 para um lead novo.
 */
export function createCadence(storeId, leadId) {
  const today = new Date()
  const addDays = (n) => {
    const d = new Date(today)
    d.setDate(d.getDate() + n)
    return d.toISOString().slice(0, 10)
  }

  const cadence = {
    leadId,
    steps: [
      { day: 1, date: addDays(1), done: false, label: 'Primeiro follow-up' },
      { day: 3, date: addDays(3), done: false, label: 'Segundo toque' },
      { day: 7, date: addDays(7), done: false, label: 'Último toque' },
    ],
    createdAt: new Date().toISOString(),
  }

  const all = read(cadenceKey(storeId), [])
  write(cadenceKey(storeId), [...all, cadence])
  return cadence
}

/**
 * Remove a cadência de um lead (quando convertido/perdido).
 */
export function removeCadence(storeId, leadId) {
  const all = read(cadenceKey(storeId), []).filter((c) => c.leadId !== leadId)
  write(cadenceKey(storeId), all)
}

/**
 * Retorna as tarefas do dia (para o Dashboard).
 */
export function getTodayTasks(storeId) {
  const today = todayISO()
  const all = read(cadenceKey(storeId), [])
  const tasks = []

  all.forEach((c) => {
    c.steps.forEach((s, idx) => {
      if (!s.done && s.date <= today) {
        tasks.push({ ...s, leadId: c.leadId, stepIdx: idx })
      }
    })
  })

  return tasks.sort((a, b) => a.date.localeCompare(b.date))
}

/**
 * Marca um passo da cadência como concluído.
 */
export function completeStep(storeId, leadId, stepIdx) {
  const all = read(cadenceKey(storeId), [])
  const c = all.find((x) => x.leadId === leadId)
  if (!c) return false
  c.steps[stepIdx].done = true
  write(cadenceKey(storeId), all)
  return true
}