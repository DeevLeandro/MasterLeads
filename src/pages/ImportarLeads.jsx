import { useRef, useState } from 'react'
import { Upload, FileSpreadsheet, ArrowRight, CheckCircle2, AlertTriangle, Download, X, Loader2, Info } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { useLeads } from '../hooks/useLeads'
import { useToast } from '../components/ui/Toast'
import { Field } from '../components/ui/Field'
import {
  parseSpreadsheet, suggestMapping, analyzeRows, commitImportBatched,
  exportRejected, TARGET_FIELDS, MAX_IMPORT_PER_BATCH,
} from '../services/importService'
import { COMMERCIAL_NAME } from '../utils/constants'

export default function ImportarLeads() {
  const { activeStore: store } = useStore()
  const toast = useToast()
  const actions = useLeads(store.id)

  const [step, setStep] = useState('upload')
  const [fileName, setFileName] = useState('')
  const [headers, setHeaders] = useState([])
  const [rows, setRows] = useState([])
  const [mapping, setMapping] = useState({})
  const [analysis, setAnalysis] = useState(null)
  const [summary, setSummary] = useState(null)
  const [progress, setProgress] = useState({ done: 0, total: 0, imported: 0 })
  const [importing, setImporting] = useState(false)
  const inputRef = useRef(null)

  async function handleFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    if (!/\.(xlsx|xls|csv)$/i.test(file.name)) return toast.error('Selecione um arquivo .xlsx, .xls ou .csv.')
    try {
      const { headers, rows } = await parseSpreadsheet(file)
      if (!headers.length) return toast.error('Planilha vazia ou sem cabeçalho.')
      setFileName(file.name)
      setHeaders(headers)
      setRows(rows)
      setMapping(suggestMapping(headers))
      setStep('mapping')
    } catch (err) {
      toast.error('Falha ao ler o arquivo: ' + err.message)
    }
  }

  function goPreview() {
    const missing = TARGET_FIELDS.filter((f) => f.required && mapping[f.key] === '')
    if (missing.length) return toast.error('Mapeie os campos obrigatórios: ' + missing.map((m) => m.label).join(', '))
    const result = analyzeRows(rows, mapping, actions.leads)
    setAnalysis(result)
    setStep('preview')
  }

  async function confirmImport() {
    setImporting(true)
    setProgress({ done: 0, total: Math.min(analysis.valid.length, MAX_IMPORT_PER_BATCH), imported: 0 })
    try {
      const result = await commitImportBatched(
        store.id,
        analysis.valid,
        [...analysis.rejected],
        (p) => setProgress(p),
      )
      actions.refresh()
      setSummary(result)
      setStep('done')
      toast.success(`${result.imported} lead(s) importado(s) do MAILING.`)
    } catch (err) {
      toast.error('Erro durante a importação: ' + err.message)
    } finally {
      setImporting(false)
    }
  }

  function reset() {
    setStep('upload')
    setFileName(''); setHeaders([]); setRows([]); setMapping({})
    setAnalysis(null); setSummary(null)
    setProgress({ done: 0, total: 0, imported: 0 })
    if (inputRef.current) inputRef.current.value = ''
  }

  const pct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0
  const vaiImportar = analysis ? Math.min(analysis.valid.length, MAX_IMPORT_PER_BATCH) : 0
  const excedente = analysis ? Math.max(0, analysis.valid.length - MAX_IMPORT_PER_BATCH) : 0

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Importar leads MAILING</h1>
          <p className="muted">
            Origem automática: MAILING · Status: Novo · Operadora detectada automaticamente ·
            Máx. {MAX_IMPORT_PER_BATCH} leads por importação · Identidade: {COMMERCIAL_NAME}.
          </p>
        </div>
        {step !== 'upload' && !importing && <button className="btn" onClick={reset}><X size={15} /> Recomeçar</button>}
      </header>

      {step === 'upload' && (
        <div className="card pad">
          <div className="import-drop">
            <FileSpreadsheet size={40} strokeWidth={1.4} />
            <h3>Selecione a planilha MAILING</h3>
            <p className="muted">
              Aceita .xlsx, .xls e .csv. Importa no máximo {MAX_IMPORT_PER_BATCH} leads por vez (sem travar).
            </p>
            <input ref={inputRef} type="file" accept=".xlsx,.xls,.csv" onChange={handleFile} hidden />
            <button className="btn btn-primary" onClick={() => inputRef.current?.click()}>
              <Upload size={16} /> Escolher arquivo
            </button>
          </div>
        </div>
      )}

      {step === 'mapping' && (
        <div className="card pad">
          <h3>Mapeamento de colunas</h3>
          <p className="muted">Arquivo: <strong>{fileName}</strong> · {rows.length} linha(s) detectada(s).</p>
          <div className="form-grid">
            {TARGET_FIELDS.map((f) => (
              <Field key={f.key} label={f.label + (f.required ? ' *' : '')}>
                <select
                  value={mapping[f.key] ?? ''}
                  onChange={(e) =>
                    setMapping((m) => ({ ...m, [f.key]: e.target.value === '' ? '' : Number(e.target.value) }))
                  }
                >
                  <option value="">— Ignorar —</option>
                  {headers.map((h, i) => (
                    <option key={i} value={i}>{h || `Coluna ${i + 1}`}</option>
                  ))}
                </select>
              </Field>
            ))}
          </div>
          <div className="actions">
            <button className="btn" onClick={reset}>Cancelar</button>
            <button className="btn btn-primary" onClick={goPreview}>
              Pré-visualizar <ArrowRight size={15} />
            </button>
          </div>
        </div>
      )}

      {step === 'preview' && analysis && (
        <div className="card pad">
          <h3>Pré-visualização</h3>

          <div className="kpis" style={{ marginBottom: 16 }}>
            <div className="kpi"><small>Total de linhas</small><strong>{rows.length}</strong></div>
            <div className="kpi"><small>Prontos para importar</small><strong>{analysis.valid.length}</strong></div>
            <div className="kpi"><small>Rejeitados</small><strong>{analysis.rejected.length}</strong></div>
            <div className="kpi"><small>Serão importados agora</small><strong>{vaiImportar}</strong></div>
          </div>

          {excedente > 0 && (
            <div className="notice notice-warn" style={{ marginBottom: 16 }}>
              <Info size={18} />
              <span>
                O limite é <strong>{MAX_IMPORT_PER_BATCH} leads por importação</strong>.
                Você tem <strong>{analysis.valid.length}</strong> válidos: <strong>{vaiImportar}</strong> serão importados agora
                e <strong>{excedente}</strong> ficarão de fora. Importe o restante em outra planilha.
              </span>
            </div>
          )}

          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Nome</th><th>Telefone</th><th>Cidade</th><th>Operadora</th><th>Interesse</th>
                </tr>
              </thead>
              <tbody>
                {analysis.valid.slice(0, Math.min(20, vaiImportar)).map((l, i) => (
                  <tr key={i}>
                    <td>{l.nome}</td>
                    <td>{l.telefone}</td>
                    <td>{l.cidade}</td>
                    <td><span className="badge">{l.operadora}</span></td>
                    <td>{l.interesse}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {analysis.valid.length > 20 && <p className="muted">Exibindo 20 de {analysis.valid.length}.</p>}

          {analysis.rejected.length > 0 && (
            <div className="notice notice-warn" style={{ marginTop: 16 }}>
              <AlertTriangle size={18} />
              <span>
                {analysis.rejected.length} linha(s) serão ignoradas
                (duplicadas, inválidas ou sem operadora identificada).
              </span>
              <button className="btn" onClick={() => exportRejected(analysis.rejected)}>
                <Download size={15} /> Exportar rejeitados
              </button>
            </div>
          )}

          {importing && (
            <div style={{ marginTop: 16 }}>
              <div className="muted" style={{ marginBottom: 6 }}>
                Importando {progress.done} de {progress.total} ({pct}%) · {progress.imported} salvos
              </div>
              <div style={{ height: 10, background: '#eee', borderRadius: 6, overflow: 'hidden' }}>
                <div style={{ width: pct + '%', height: '100%', background: '#0057ff', transition: 'width .2s' }} />
              </div>
            </div>
          )}

          <div className="actions">
            <button className="btn" onClick={() => setStep('mapping')} disabled={importing}>Voltar</button>
            <button
              className="btn btn-primary"
              disabled={importing || vaiImportar === 0}
              onClick={confirmImport}
            >
              {importing
                ? <><Loader2 size={15} className="spin" /> Importando...</>
                : `Confirmar importação (${vaiImportar})`}
            </button>
          </div>
        </div>
      )}

      {step === 'done' && summary && (
        <div className="card pad">
          <div className="notice notice-ok" style={{ marginBottom: 16 }}>
            <CheckCircle2 size={18} />
            <span>
              Importação concluída. {summary.imported} lead(s) cadastrado(s) com origem MAILING e status Novo.
            </span>
          </div>
          <div className="kpis">
            <div className="kpi"><small>Total</small><strong>{summary.total}</strong></div>
            <div className="kpi"><small>Importados</small><strong>{summary.imported}</strong></div>
            <div className="kpi"><small>Duplicados</small><strong>{summary.duplicates}</strong></div>
            <div className="kpi"><small>Inválidos / sem operadora</small><strong>{summary.invalid}</strong></div>
            <div className="kpi"><small>Acima do limite</small><strong>{summary.overflow || 0}</strong></div>
          </div>
          <div className="actions">
            {summary.rejected.length > 0 && (
              <button className="btn" onClick={() => exportRejected(summary.rejected)}>
                <Download size={15} /> Exportar rejeitados
              </button>
            )}
            <button className="btn" onClick={reset}>Importar outra planilha</button>
            <a className="btn btn-primary" href="#/leads">Ir para Leads</a>
          </div>
        </div>
      )}
    </>
  )
}