import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Menu } from 'lucide-react'
import Sidebar from './Sidebar'
import { useStore } from '../../context/StoreContext'

export default function Layout() {
  const [open, setOpen] = useState(false)
  const { activeStore } = useStore()
  return (
    <div className="shell">
      <Sidebar open={open} onNavigate={() => setOpen(false)} />
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <div className="main">
        <header className="topbar">
          <button className="icon-btn" onClick={() => setOpen(true)} aria-label="Abrir menu"><Menu size={22} /></button>
          <strong>{activeStore.nome}</strong>
        </header>
        <div className="content"><Outlet /></div>
      </div>
    </div>
  )
}
