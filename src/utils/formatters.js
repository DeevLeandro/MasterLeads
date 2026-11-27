import { format, parseISO, isValid } from 'date-fns'

export const onlyDigits = (v = '') => String(v).replace(/\D/g, '')

export function normalizePhone(v) {
  const d = onlyDigits(v)
  return d.length >= 12 && d.startsWith('55') ? d.slice(2) : d
}

export function toWhatsAppNumber(v) {
  const n = normalizePhone(v)
  return n ? '55' + n : ''
}

export function formatPhone(v) {
  const n = normalizePhone(v)
  if (n.length === 11) return `(${n.slice(0, 2)}) ${n.slice(2, 7)}-${n.slice(7)}`
  if (n.length === 10) return `(${n.slice(0, 2)}) ${n.slice(2, 6)}-${n.slice(6)}`
  return v || ''
}

export const todayISO = () => format(new Date(), 'yyyy-MM-dd')

export function formatDate(iso) {
  if (!iso) return '—'
  const d = parseISO(iso)
  return isValid(d) ? format(d, 'dd/MM/yyyy') : '—'
}

export function formatDateTime(iso) {
  if (!iso) return '—'
  const d = parseISO(iso)
  return isValid(d) ? format(d, 'dd/MM/yyyy HH:mm') : '—'
}

export function formatCurrency(v) {
  if (v === '' || v === null || v === undefined || isNaN(Number(v))) return '—'
  return Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export const slug = (s = '') =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export const statusClass = (s = '') => 'st-' + slug(s)

/**
 * Remove CPF/CNPJ e quaisquer sequências numéricas do texto.
 * Ex.: "52.947.840 EDUARDA MALTAS FURTADO DE SOUZA" → "EDUARDA MALTAS FURTADO DE SOUZA"
 */
export function stripDocsAndNumbers(text = '') {
  if (!text) return ''
  return String(text)
    // remove CPF (###.###.###-##) e CNPJ (##.###.###/####-##) formatados
    .replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, ' ')
    .replace(/\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/g, ' ')
    // remove sequências numéricas (com ou sem pontuação) isoladas
    .replace(/[\d.,/-]{3,}/g, ' ')
    // remove números soltos restantes
    .replace(/\b\d+\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Limpa o nome do lead:
 *  - remove CPF/CNPJ/números
 *  - mantém apenas letras (e apóstrofos/hífens legítimos de nomes)
 *  - normaliza espaços
 *  - deixa em Title Case (Eduarda Maltas Furtado de Souza)
 */
export function cleanLeadName(raw = '') {
  const sem = stripDocsAndNumbers(raw)
  if (!sem) return ''
  // mantém letras acentuadas, espaços, apóstrofos e hífens
  const letras = sem
    .replace(/[^A-Za-zÀ-ÖØ-öø-ÿ' -]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!letras) return ''
  return letras
    .toLowerCase()
    .split(' ')
    .map((w) => (w.length <= 2 && ['de', 'da', 'do', 'das', 'dos', 'e'].includes(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ')
}

/**
 * Para a saudação do WhatsApp: só primeiro nome.
 * Ex.: "Eduarda Maltas Furtado de Souza" → "Eduarda"
 */
export function firstDisplayName(fullName = '') {
  const limpo = cleanLeadName(fullName)
  if (!limpo) return ''
  return limpo.split(' ')[0]
}