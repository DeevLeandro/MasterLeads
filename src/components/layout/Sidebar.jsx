import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, Users, Upload, CalendarClock,
  BarChart3, Settings, MapPin, Repeat, MessageCircle,
  Target, Trophy
} from 'lucide-react'
import { useStore } from '../../context/StoreContext'
import { APP_VERSION, COMMERCIAL_NAME } from '../../utils/constants'
import { Logo } from '../ui/Logo'

const NAV = [
  { to: '/dashboard',     label: 'Dashboard',        icon: LayoutDashboard },
  { to: '/radar',         label: 'Radar de Oportunidades', icon: Target },
  { to: '/leads',         label: 'Leads',            icon: Users },
  { to: '/importar',      label: 'Importar MAILING', icon: Upload },
  { to: '/follow-ups',    label: 'Follow-ups',       icon: CalendarClock },
  { to: '/whatsapp',      label: 'Central WhatsApp', icon: MessageCircle },
  { to: '/metas',         label: 'Minhas Metas',     icon: Trophy },
  { to: '/relatorios',    label: 'Relatórios',       icon: BarChart3 },
  { to: '/configuracoes', label: 'Configurações',    icon: Settings },
]

export default function Sidebar({ open, onNavigate, collapsed }) {
  const { activeStore, leave } = useStore()
  
  return (
    <aside className={`sidebar ${open ? 'open' : ''} ${collapsed ? 'collapsed' : ''}`}>
      <div className="brand">
        <Logo size={38} />
        <div>
          <strong>MASTER LEADS</strong>
        </div>
      </div>
      <nav>
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            <Icon size={18} /> {label}
          </NavLink>
        ))}
      </nav>
      <div className="side-foot">
        <div className="store-chip">
          <strong>{activeStore?.nome || '—'}</strong>
          <small>
            <MapPin size={12} /> {activeStore?.cidade || '—'} - {activeStore?.estado || '—'}
          </small>
        </div>
        <button className="btn btn-ghost" onClick={leave}>
          <Repeat size={15} /> Trocar de vendedor
        </button>
        <small className="version">v{APP_VERSION}</small>
      </div>
    </aside>
  )
}