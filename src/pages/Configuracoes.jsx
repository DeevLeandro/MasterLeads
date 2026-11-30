import { useState, useEffect } from 'react'
import { Download, UploadCloud, AlertTriangle, CheckCircle2, Database, FileSpreadsheet, HardDrive } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { useLeads } from '../hooks/useLeads'
import { useToast } from '../components/ui/Toast'
import { StoreForm } from '../components/forms/StoreForm'
import { downloadBackup, getLastBackup, restoreBackup } from '../services/backupService'
import { formatDateTime } from '../utils/formatters'
import { COMMERCIAL_NAME } from '../utils/constants'
import * as XLSX from 'xlsx'

export default function Configuracoes() {
  const { activeStore: store, update } = useStore()
  const { leads, refresh } = useLeads(store.id)
  const toast = useToast()
  const last = getLastBackup(store.id)
  const [restoring, setRestoring] = useState(false)
  
  // Estados do sistema de armazenamento
  const [storageKB, setStorageKB] = useState(0)
  const [storageLimitKB] = useState(5120) // 5MB é o limite padrão seguro do LocalStorage

  useEffect(() => {
    // Calcula o tamanho total dos dados salvos no navegador
    let totalBytes = 0
    for (const key in localStorage) {
      if (Object.hasOwn(localStorage, key)) {
        totalBytes += (localStorage[key].length * 2) // Aproximação de UTF-16
      }
    }
    setStorageKB((totalBytes / 1024).toFixed(1))
  }, [leads])

  const storagePct = Math.min(100, (storageKB / storageLimitKB) * 100)

  // ... (funções exportExcel, exportCSV, handleFileSelect e confirmRestore ficam iguais) ...
  const [importData, setImportData] = useState(null)
  const [importFileName, setImportFileName] = useState('')

  function save(data) {
    try { update(store.id, data); toast.success('Perfil atualizado.') } catch (err) { toast.error(err.message) }
  }

  function exportExcel() {
    const ws = XLSX.utils.json_to_sheet(leads.map(l => ({
      Nome: l.nome, Telefone: l.telefone, Cidade: l.cidade, Operadora: l.operadora,
      Interesse: l.interesse, Origem: l.origem, Status: l.status, Proximo_Contato: l.proximoContato
    })))
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Leads')
    XLSX.writeFile(wb, `leads-tim-${store.nome}.xlsx`)
  }

  function exportCSV() {
    const headers = ['Nome', 'Telefone', 'Cidade', 'Operadora', 'Interesse', 'Origem', 'Status']
    const rows = leads.map(l => [l.nome, l.telefone, l.cidade, l.operadora, l.interesse, l.origem, l.status])
    const csvContent = [headers.join(';'), ...rows.map(r => r.map(c => `"${c || ''}"`).join(';'))].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `leads-tim-${store.nome}.csv`; a.click()
    URL.revokeObjectURL(url)
  }

  function handleFileSelect(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target.result)
        if (!json.leads || !Array.isArray(json.leads)) throw new Error('Arquivo inválido.')
        setImportData(json)
        setImportFileName(file.name)
      } catch (err) {
        toast.error('Arquivo de backup inválido ou corrompido.')
      }
      e.target.value = ''
    }
    reader.readAsText(file)
  }

  function confirmRestore(mode) {
    setRestoring(true)
    try {
      const res = restoreBackup(store.id, importData, mode)
      refresh()
      toast.success(`Restauração concluída! ${res.imported} importados, ${res.skipped} ignorados.`)
      setImportData(null)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setRestoring(false)
    }
  }

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <header className="page-head">
        <div>
          <h1 style={{ fontSize: '1.8rem', color: '#0F172A' }}>Configurações</h1>
          <p className="muted">Seu perfil · Identidade: {COMMERCIAL_NAME}</p>
        </div>
      </header>

      <div className="card pad" style={{ marginBottom: 20 }}>
        <h3>Meu perfil de vendedor</h3>
        <StoreForm initial={store} submitLabel="Salvar perfil" onSubmit={save} />
      </div>

      {/* GERENCIAMENTO DE DADOS E BACKUP */}
      <div className="card pad" style={{ border: '2px solid #3B82F6', background: '#EFF6FF', marginBottom: 20 }}>
        <h3 style={{ color: '#1E3A8A', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
          <Database size={20} /> Gerenciamento de Dados
        </h3>
        
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
          <div style={{ background: '#fff', borderRadius: 8, padding: 16, border: '1px solid #BFDBFE' }}>
            <p style={{ margin: '0 0 4px 0', fontWeight: 600, color: '#1E3A8A' }}>Leads Protegidos:</p>
            <p style={{ margin: 0, fontSize: '1.4rem', color: '#2563EB', fontWeight: 700 }}>{leads.length}</p>
          </div>
          <div style={{ background: '#fff', borderRadius: 8, padding: 16, border: '1px solid #BFDBFE' }}>
            <p style={{ margin: '0 0 4px 0', fontWeight: 600, color: '#1E3A8A' }}>Último Backup:</p>
            <p style={{ margin: 0, fontSize: '1rem', color: '#2563EB', fontWeight: 600 }}>
              {last ? formatDateTime(last) : 'Nunca feito'}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
          <button className="btn btn-primary" onClick={() => { downloadBackup(store); toast.success('Backup seguro gerado!') }} style={{ flex: 1 }}>
            <Download size={16} /> Exportar Backup (JSON)
          </button>
          <label className="btn" style={{ flex: 1, borderColor: '#3B82F6', color: '#1E3A8A', background: '#DBEAFE', cursor: 'pointer' }}>
            <UploadCloud size={16} /> Importar Backup
            <input type="file" accept=".json" onChange={handleFileSelect} style={{ display: 'none' }} />
          </label>
        </div>

        <hr style={{ border: '0', borderTop: '1px dashed #BFDBFE', margin: '16px 0' }} />
        
        <p style={{ margin: '0 0 12px 0', fontWeight: 600, color: '#1E3A8A', fontSize: '.9rem' }}>Exportar Planilha de Leads:</p>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn" onClick={exportExcel} style={{ flex: 1, background: '#fff', color: '#16A34A', borderColor: '#86EFAC' }}>
            <FileSpreadsheet size={16} /> Baixar Excel
          </button>
          <button className="btn" onClick={exportCSV} style={{ flex: 1, background: '#fff', color: '#475569' }}>
            <Download size={16} /> Baixar CSV
          </button>
        </div>
      </div>

      {/* NOVO: SAÚDE DO SISTEMA (ESPAÇO DE ARMAZENAMENTO) */}
      <div className="card pad" style={{ border: '1px solid #E2E8F0', background: '#F8FAFC' }}>
        <h3 style={{ color: '#334155', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
          <HardDrive size={20} /> Saúde do Sistema
        </h3>
        
        <div style={{ marginBottom: 8, display: 'flex', justifyContent: 'space-between', fontSize: '.85rem', fontWeight: 600, color: '#475569' }}>
          <span>Uso de Armazenamento Local</span>
          <span>{storageKB} KB / {storageLimitKB} KB</span>
        </div>
        
        <div style={{ height: 12, background: '#E2E8F0', borderRadius: 6, overflow: 'hidden', marginBottom: 12 }}>
          <div style={{ 
            height: '100%', 
            width: `${storagePct}%`, 
            background: storagePct > 85 ? '#DC2626' : storagePct > 60 ? '#F59E0B' : '#16A34A',
            transition: 'width 0.5s ease'
          }} />
        </div>

        {storagePct > 85 ? (
          <div style={{ background: '#FEF2F2', border: '1px solid #FCA5A5', padding: 12, borderRadius: 8, display: 'flex', gap: 8 }}>
            <AlertTriangle size={18} color="#DC2626" style={{ flexShrink: 0 }} />
            <p style={{ margin: 0, fontSize: '.85rem', color: '#991B1B' }}>
              <strong>Atenção:</strong> O armazenamento do navegador está quase cheio. Se ele encher, novos leads não serão salvos. Recomendamos <strong>fazer um backup agora</strong> e limpar o cache do navegador para liberar espaço.
            </p>
          </div>
        ) : (
          <div style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', padding: 12, borderRadius: 8, display: 'flex', gap: 8 }}>
            <CheckCircle2 size={18} color="#16A34A" style={{ flexShrink: 0 }} />
            <p style={{ margin: 0, fontSize: '.85rem', color: '#166534' }}>
              <strong>Tudo certo:</strong> O navegador tem espaço de sobra para continuar crescendo. Lembre-se de exportar o backup uma vez por semana.
            </p>
          </div>
        )}
      </div>

      {/* MODAL DE RESTAURAÇÃO */}
      {importData && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'grid', placeItems: 'center', zIndex: 9999 }}>
          <div style={{ background: '#fff', padding: 24, borderRadius: 12, maxWidth: 500, width: '90%', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)' }}>
            <h3 style={{ marginTop: 0, color: '#0F172A' }}>Restaurar Backup</h3>
            <p className="muted" style={{ fontSize: '.9rem' }}>
              Arquivo: <strong>{importFileName}</strong><br/>
              Vendedor Origem: <strong>{importData.vendedor?.nome || 'Desconhecido'}</strong><br/>
              Leads no arquivo: <strong>{importData.leads.length}</strong>
            </p>
            
            <div style={{ background: '#FEF2F2', border: '1px solid #FCA5A5', padding: 12, borderRadius: 8, marginBottom: 16 }}>
              <p style={{ margin: 0, fontSize: '.85rem', color: '#991B1B' }}>
                <strong>Como deseja importar?</strong><br/>
                Escolha "Substituir" para sobrescrever seus dados atuais. Escolha "Mesclar" para apenas adicionar os leads novos (recomendado).
              </p>
            </div>

            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn" onClick={() => setImportData(null)} style={{ flex: 1 }}>Cancelar</button>
              <button className="btn" onClick={() => confirmRestore('substituir')} style={{ flex: 1, background: '#DC2626', color: '#fff' }} disabled={restoring}>
                Substituir
              </button>
              <button className="btn btn-primary" onClick={() => confirmRestore('mesclar')} style={{ flex: 1 }} disabled={restoring}>
                {restoring ? 'Mesclando...' : 'Mesclar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}