import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { StoreProvider, useStore } from './context/StoreContext'
import { ToastProvider } from './components/ui/Toast'
import Layout from './components/layout/Layout'
import Onboarding from './pages/Onboarding'
import Dashboard from './pages/Dashboard'
import Leads from './pages/Leads'
import ImportarLeads from './pages/ImportarLeads'
import Configuracoes from './pages/Configuracoes'
import FollowUps from './pages/FollowUps'
import WhatsAppCentral from './pages/WhatsAppCentral'
import Relatorios from './pages/Relatorios'
import Radar from './pages/Radar' // NOVO
import Metas from './pages/Metas' // NOVO

function PrivateArea() {
  const ctx = useStore()
  if (!ctx) return null
  const { activeStore } = ctx
  if (!activeStore) return <Onboarding />
  
  return (
    <Routes>
      <Route element={<Layout key={activeStore.id} />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="radar" element={<Radar />} /> {/* NOVO */}
        <Route path="leads" element={<Leads />} />
        <Route path="importar" element={<ImportarLeads />} />
        <Route path="follow-ups" element={<FollowUps />} />
        <Route path="whatsapp" element={<WhatsAppCentral />} />
        <Route path="metas" element={<Metas />} /> {/* NOVO */}
        <Route path="relatorios" element={<Relatorios />} />
        <Route path="configuracoes" element={<Configuracoes />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <HashRouter>
      <ToastProvider>
        <StoreProvider>
          <Routes>
            <Route path="/*" element={<PrivateArea />} />
          </Routes>
        </StoreProvider>
      </ToastProvider>
    </HashRouter>
  )
}