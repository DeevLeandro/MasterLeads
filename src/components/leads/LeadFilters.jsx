import { Search, X } from 'lucide-react'
import { OPERADORAS, STATUS_LEAD, ORIGENS } from '../../utils/constants'

export function LeadFilters({ filters, setFilters }) {
  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }))
  const active = Object.values(filters).some(Boolean)
  const sel = (k, label, opts) => (
    <select value={filters[k]} onChange={set(k)} aria-label={label}>
      <option value="">{label}</option>
      {opts.map((o) => <option key={o}>{o}</option>)}
    </select>
  )
  return (
    <div className="filters">
      <div className="search">
        <Search size={16} />
        <input value={filters.q} onChange={set('q')} placeholder="Buscar por nome ou telefone" aria-label="Buscar" />
      </div>
      {sel('operadora', 'Operadora', OPERADORAS)}
      {sel('status', 'Status', STATUS_LEAD)}
      {sel('origem', 'Origem', ORIGENS)}
      {active && (
        <button className="btn btn-ghost" onClick={() => setFilters({ q: '', operadora: '', status: '', origem: '' })}>
          <X size={15} /> Limpar
        </button>
      )}
    </div>
  )
}