import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, Users, Upload, Megaphone, ArrowLeftRight,
  Building2, CalendarClock, BarChart3, Settings, MapPin, Repeat,
} from 'lucide-react'
import { useStore } from '../../context/StoreContext'
import { APP_VERSION, COMMERCIAL_NAME } from '../../utils/constants'
import { Logo } from '../ui/Logo'

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/leads', label: 'Leads', icon: Users },
  { to: '/importar', label: 'Importar MAILING', icon: Upload },
  { to: '/captar-clientes', label: 'Captar clientes', icon: Megaphone },
  { to: '/portabilidade', label: 'Portabilidade', icon: ArrowLeftRight },
  { to: '/prospeccao', label: 'Prospecção empresarial', icon: Building2 },
  { to: '/follow-ups', label: 'Follow-ups', icon: CalendarClock },
  { to: '/relatorios', label: 'Relatórios', icon: BarChart3 },
  { to: '/configuracoes', label: 'Configurações', icon: Settings },
]

export default function Sidebar({ open, onNavigate }) {
  const { activeStore, leave } = useStore()
  return (
    <aside className={`sidebar ${open ? 'open' : ''}`}>
      <div className="brand">
        {/* AQUI ESTÁ A NOVA LOGO */}
        <Logo size={38} />
        
        <div>
          <strong>MASTER LEADS</strong>
          <small>{COMMERCIAL_NAME}</small>
        </div>
      </div>
      <nav>
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} onClick={onNavigate} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <Icon size={18} /> {label}
          </NavLink>
        ))}
      </nav>
      <div className="side-foot">
        <div className="store-chip">
          <strong>{activeStore?.nome || '—'}</strong>
          <small><MapPin size={12} /> {activeStore?.cidade || '—'} - {activeStore?.estado || '—'}</small>
        </div>
        <button className="btn btn-ghost" onClick={leave}><Repeat size={15} /> Trocar de vendedor</button>
        <small className="version">v{APP_VERSION}</small>
      </div>
    </aside>
  )
}