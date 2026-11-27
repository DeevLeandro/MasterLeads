import { normalizePhone } from './formatters'

/**
 * Tabela de prefixos por operadora (DDD + 2 dígitos do número).
 * Fonte: faixas históricas da Anatel (aproximação; a portabilidade móvel
 * permite que o número tenha migrado de operadora — use como SUGESTÃO).
 */
const TIM = new Set([
  // SC (Camboriú fica 47) - faixas TIM mais comuns
  '4799', '4798', '4797', '4796',
  // faixas nacionais TIM comuns
  '1199', '2199', '3199', '4199', '5199', '6199', '7199', '8199',
])

const CLARO = new Set([
  // SC - faixas Claro
  '4788', '47988', '47988',
  // faixas nacionais Claro comuns
  '1197', '2197', '3197', '4197', '5197', '6197', '7197', '8197',
])

const VIVO = new Set([
  // SC - faixas Vivo
  '4799', '4798', // sobreposição com TIM — ver lógica abaixo
  '1196', '2196', '3196', '4196', '5196', '6196', '7196', '8196',
])

/**
 * Regras por DDD 47 (Camboriú / litoral SC) — as mais usadas pelo vendedor:
 *   47 88xx-xxxx  → Claro
 *   47 988xx-xxxx → Claro (celular com 9)
 *   47 97xx-xxxx  → TIM
 *   47 997xx-xxxx → TIM
 *   47 996xx-xxxx → TIM
 *   47 999xx-xxxx → Vivo (provável — fica como sugestão)
 *   47 91..96xx   → Vivo
 */
export function detectOperadora(phone) {
  const n = normalizePhone(phone) // DDD + número, sem 55
  if (!n || n.length < 10) return 'Não informado'

  const ddd = n.slice(0, 2)
  const rest = n.slice(2) // 8 ou 9 dígitos
  const cel = rest.length === 9 ? rest.slice(0, 2) : rest.slice(0, 1) // 2 primeiros após o 9
  const pref2 = rest.slice(0, 2)

  // Regras específicas DDD 47 (loja TIM Camboriú)
  if (ddd === '47') {
    // Claro: 4788xx, 47988xx
    if (pref2 === '88' || pref2 === '988' || rest.startsWith('988')) return 'Claro'
    // TIM: 4797xx, 47997xx, 47996xx
    if (pref2 === '97' || rest.startsWith('997') || rest.startsWith('996')) return 'TIM'
    // Vivo provável: 4799xx (sem ser 996/997/998/999)
    if (rest.startsWith('999') || rest.startsWith('998') || rest.startsWith('991') || rest.startsWith('992') || rest.startsWith('993')) return 'Vivo'
    if (pref2 === '91' || pref2 === '92' || pref2 === '93' || pref2 === '94' || pref2 === '95' || pref2 === '96') return 'Vivo'
    return 'Não informado'
  }

  // Fallback nacional (aproximação por prefixo)
  const key4 = ddd + cel
  if (TIM.has(key4) || TIM.has(ddd + pref2)) return 'TIM'
  if (CLARO.has(key4) || CLARO.has(ddd + pref2)) return 'Claro'
  if (VIVO.has(key4) || VIVO.has(ddd + pref2)) return 'Vivo'
  return 'Não informado'
}