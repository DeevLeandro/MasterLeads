import * as XLSX from 'xlsx'
import { normalizePhone, toWhatsAppNumber, cleanLeadName } from '../utils/formatters'
import { createLead } from './leadService'
import { detectOperadora } from '../utils/operadoraDetector'

export const MAX_IMPORT_PER_BATCH = 400

export const TARGET_FIELDS = [
  { key: 'nome', label: 'Nome', required: true },
  { key: 'telefone', label: 'Telefone / WhatsApp', required: true },
  { key: 'cidade', label: 'Cidade' },
  { key: 'estado', label: 'Estado' },
  { key: 'operadora', label: 'Operadora' },
  { key: 'interesse', label: 'Plano / Interesse' },
  { key: 'email', label: 'E-mail' },
  { key: 'observacoes', label: 'Outras informações' },
]

const HEADER_HINTS = {
  nome: ['nome', 'cliente', 'contato', 'lead'],
  telefone: ['telefone', 'celular', 'whatsapp', 'fone', 'numero', 'número', 'tel'],
  cidade: ['cidade', 'municipio', 'município'],
  estado: ['estado', 'uf'],
  operadora: ['operadora', 'carrier'],
  interesse: ['plano', 'interesse', 'produto', 'oferta'],
  email: ['email', 'e-mail'],
  observacoes: ['obs', 'observacao', 'observação', 'nota', 'detalhe', 'informacao', 'informação'],
}

const fold = (s = '') => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

/** Lê o arquivo no navegador e devolve { headers, rows } */
export async function parseSpreadsheet(file) {
  const buf = await file.arrayBuffer()
  const wb = XLSX.read(buf, { type: 'array' })
  const ws = wb.Sheets[wb.SheetNames[0]]
  const matrix = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false })
  if (!matrix.length) return { headers: [], rows: [] }
  const headers = matrix[0].map((h) => String(h || '').trim())
  const rows = matrix.slice(1).filter((r) => r.some((c) => String(c).trim() !== ''))
  return { headers, rows }
}

/** Sugere mapeamento automático com base nos cabeçalhos */
export function suggestMapping(headers) {
  const map = {}
  for (const field of TARGET_FIELDS) {
    const hints = HEADER_HINTS[field.key] || []
    const idx = headers.findIndex((h) => {
      const f = fold(h)
      return hints.some((hint) => f.includes(hint))
    })
    map[field.key] = idx >= 0 ? idx : ''
  }
  return map
}

/**
 * Constrói o lead a partir de uma linha, aplicando:
 *  - limpeza do nome (remove CPF/CNPJ/números + Title Case)
 *  - normalização de telefone
 *  - detecção de operadora (coluna > detectOperadora > rejeita se "Não informado")
 *  - validações de nome e telefone
 */
function buildLeadFromRow(row, mapping) {
  const get = (k) => (mapping[k] !== '' && mapping[k] != null ? String(row[mapping[k]] ?? '').trim() : '')

  const nome = cleanLeadName(get('nome'))
  const telRaw = get('telefone')
  const email = get('email')
  const obs = get('observacoes')

  const problems = []
  if (!nome || nome.length < 2) problems.push('Nome ausente/curto.')
  const tel = normalizePhone(telRaw)
  if (!(tel.length === 10 || tel.length === 11)) problems.push('Telefone inválido.')

  const operadoraPlanilha = get('operadora')
  const operadoraDetectada = detectOperadora(tel)
  const operadoraFinal = operadoraPlanilha || operadoraDetectada

  if (!operadoraFinal || operadoraFinal === 'Não informado') {
    problems.push('Operadora não identificada.')
  }

  const lead = {
    nome,
    telefone: tel,
    cidade: get('cidade') || 'Camboriú',
    operadora: operadoraFinal || 'Não informado',
    valorAtual: '',
    consumo: '',
    interesse: get('interesse') || 'Plano de telefonia',
    origem: 'MAILING',
    vendedor: '',
    status: 'Novo',
    observacoes: [email && `E-mail: ${email}`, obs].filter(Boolean).join(' · '),
    proximoContato: '',
  }
  return { lead, problems }
}

/**
 * Classifica as linhas em:
 *  - valid: podem ser importadas
 *  - rejected: motivo preenchido (dup, inválido, sem operadora)
 */
export function analyzeRows(rows, mapping, existingLeads = []) {
  const existing = new Set(existingLeads.map((l) => toWhatsAppNumber(l.telefone)))
  const seen = new Set()
  const valid = []
  const rejected = []

  rows.forEach((row, i) => {
    const { lead, problems } = buildLeadFromRow(row, mapping)
    const wa = toWhatsAppNumber(lead.telefone)

    if (wa && existing.has(wa)) {
      rejected.push({ row: i + 2, motivo: 'Telefone já cadastrado na carteira.', dados: row })
      return
    }
    if (wa && seen.has(wa)) {
      rejected.push({ row: i + 2, motivo: 'Telefone duplicado dentro da própria planilha.', dados: row })
      return
    }
    if (problems.length) {
      rejected.push({ row: i + 2, motivo: problems.join(' '), dados: row })
      return
    }
    seen.add(wa)
    valid.push(lead)
  })

  return { valid, rejected }
}

/**
 * Importa em LOTES para não travar a UI em planilhas grandes.
 * Limite rígido de 400 leads por importação (o excedente vai para rejected).
 * onProgress({ done, total, imported }) é chamado a cada lote.
 */
export async function commitImportBatched(storeId, validLeads, rejected, onProgress) {
  const BATCH = 50
  const rejectedCopy = [...rejected]
  let imported = 0

  const accepted = validLeads.slice(0, MAX_IMPORT_PER_BATCH)
  const overflow = validLeads.slice(MAX_IMPORT_PER_BATCH)

  for (const lead of overflow) {
    rejectedCopy.push({
      row: '—',
      motivo: `Limite de ${MAX_IMPORT_PER_BATCH} leads por importação atingido. Reimporte em outra planilha.`,
      dados: lead,
    })
  }

  const total = accepted.length

  for (let i = 0; i < total; i += BATCH) {
    const chunk = accepted.slice(i, i + BATCH)
    for (const lead of chunk) {
      try {
        createLead(storeId, lead)
        imported++
      } catch (err) {
        rejectedCopy.push({ row: '—', motivo: `Erro ao salvar: ${err.message}`, dados: lead })
      }
    }
    onProgress?.({ done: Math.min(i + BATCH, total), total, imported })
    await new Promise((r) => setTimeout(r, 0))
  }

  return {
    total: total + rejectedCopy.length,
    imported,
    duplicates: rejectedCopy.filter((r) => /duplicado|já cadastrado/i.test(r.motivo)).length,
    invalid: rejectedCopy.filter((r) => /inválido|ausente|curto|operadora não identificada/i.test(r.motivo)).length,
    overflow: overflow.length,
    problems: rejectedCopy.filter(
      (r) => !/duplicado|já cadastrado|inválido|ausente|curto|operadora não identificada|limite de/i.test(r.motivo)
    ).length,
    rejected: rejectedCopy,
  }
}

/** Mantido por compatibilidade — usa a versão em lote internamente. */
export async function commitImport(storeId, validLeads, rejected) {
  return commitImportBatched(storeId, validLeads, rejected)
}

/** Exporta rejeitados em CSV */
export function exportRejected(rejected) {
  const header = ['Linha', 'Motivo', 'Dados']
  const lines = [header.join(';')]
  for (const r of rejected) {
    const dados = Array.isArray(r.dados) ? r.dados.join(' | ') : JSON.stringify(r.dados)
    lines.push([r.row, r.motivo, dados].map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';'))
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'mailing-rejeitados.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}