import { useState, useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import Sidebar from './Sidebar'
import { useStore } from '../../context/StoreContext'

export default function Layout() {
  const [open, setOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => {
    return localStorage.getItem('@MasterLeads:menuCollapsed') === 'true'
  })
  
  const { activeStore } = useStore()

  useEffect(() => {
    localStorage.setItem('@MasterLeads:menuCollapsed', String(collapsed))
  }, [collapsed])

  return (
    <div className={`shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <Sidebar open={open} onNavigate={() => setOpen(false)} collapsed={collapsed} />
      
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      
      <div className="main">
        {/* BARRA SUPERIOR (TOPBAR) FORÇADA A APARECER */}
        <header className="topbar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 32px', background: '#fff', borderBottom: '1px solid #E2E8F0' }}>
          
          <div className="row" style={{ gap: 12, alignItems: 'center' }}>
            {/* Botão mobile */}
            <button 
              className="icon-btn" 
              onClick={() => setOpen(true)} 
              style={{ display: 'var(--show-mobile, none)' }}
            >
              <Menu size={22} />
            </button>
            
            {/* Botão desktop (Sempre visível em telas grandes) */}
            <button 
              onClick={() => setCollapsed(!collapsed)} 
              style={{ 
                display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', 
                border: '1px solid #CBD5E1', background: '#F8FAFC', borderRadius: 6,
                cursor: 'pointer', color: '#475569', fontWeight: 600, fontSize: '.85rem'
              }}
            >
              {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
              {collapsed ? 'Expandir Menu' : 'Recolher Menu'}
            </button>
          </div>
          
          <strong style={{ fontSize: '1.1rem', color: '#0F172A' }}>{activeStore.nome}</strong>
        </header>
        
        <div className="content" style={{ paddingTop: 24 }}><Outlet /></div>
      </div>
    </div>
  )
}