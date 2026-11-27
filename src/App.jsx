import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { StoreProvider, useStore } from './context/StoreContext'
import { ToastProvider } from './components/ui/Toast'
import Layout from './components/layout/Layout'
import Onboarding from './pages/Onboarding'
import Dashboard from './pages/Dashboard'
import Leads from './pages/Leads'
import ImportarLeads from './pages/ImportarLeads'
import Configuracoes from './pages/Configuracoes'
import Captacao from './pages/Captacao'
import Placeholder from './pages/Placeholder'

function PrivateArea() {
  const ctx = useStore()
  // Guarda defensiva: se o Provider não estiver na árvore, evita crash silencioso
  if (!ctx) {
    return (
      <main className="onb">
        <section className="onb-card">
          <h1>Erro de contexto</h1>
          <p className="muted">
            O <code>StoreProvider</code> não está envolvendo esta área.
            Verifique se <code>App.jsx</code> mantém <code>&lt;StoreProvider&gt;</code> em volta das rotas.
          </p>
        </section>
      </main>
    )
  }
  const { activeStore } = ctx
  if (!activeStore) return <Onboarding />
  return (
    <Routes>
      <Route element={<Layout key={activeStore.id} />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="leads" element={<Leads />} />
        <Route path="importar" element={<ImportarLeads />} />
        <Route path="captar-clientes" element={<Placeholder title="Captar clientes" phase={3} />} />
        <Route path="portabilidade" element={<Placeholder title="Portabilidade" phase={3} />} />
        <Route path="prospeccao" element={<Placeholder title="Prospecção empresarial" phase={3} />} />
        <Route path="follow-ups" element={<Placeholder title="Follow-ups" phase={2} />} />
        <Route path="relatorios" element={<Placeholder title="Relatórios" phase={3} />} />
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
            <Route path="/captar" element={<Captacao />} />
            <Route path="/captar/:storeId" element={<Captacao />} />
            <Route path="/*" element={<PrivateArea />} />
          </Routes>
        </StoreProvider>
      </ToastProvider>
    </HashRouter>
  )
}