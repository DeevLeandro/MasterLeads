import { useState } from 'react'
import { Target, ArrowRight, MapPin, AlertTriangle } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { useToast } from '../components/ui/Toast'
import { StoreForm } from '../components/forms/StoreForm'
import { storageAvailable } from '../services/storageService'
import { APP_VERSION, COMMERCIAL_NAME } from '../utils/constants'

export default function Onboarding() {
  const { stores, create, select } = useStore()
  const toast = useToast()
  const [creating, setCreating] = useState(stores.length === 0)
  const canStore = storageAvailable()

  function handleCreate(data) {
    try {
      create(data)
      toast.success('Perfil criado. Bem-vindo!')
    } catch (err) {
      toast.error(err.message)
    }
  }

  return (
    <main className="onb">
      <section className="onb-card">
        <div className="brand brand-lg">
          <span className="brand-mark"><Target size={22} /></span>
          <div><strong>{COMMERCIAL_NAME}</strong><small>CRM comercial do vendedor.</small></div>
        </div>
        <h1>Bem-vindo ao {COMMERCIAL_NAME}.</h1>
        <p className="lead">Cadastre seu perfil de vendedor para começar a trabalhar sua carteira de leads.</p>

        {!canStore && (
          <div className="notice notice-warn">
            <AlertTriangle size={18} />
            <span>Este navegador está bloqueando o armazenamento local (modo anônimo?). Os dados não serão salvos.</span>
          </div>
        )}

        {creating ? (
          <StoreForm submitLabel="Criar meu perfil" onSubmit={handleCreate} onCancel={stores.length ? () => setCreating(false) : null} />
        ) : (
          <>
            <h3 className="onb-sub">Vendedores neste navegador</h3>
            <ul className="profile-list">
              {stores.map((s) => (
                <li key={s.id}>
                  <button className="profile" onClick={() => select(s.id)}>
                    <span><strong>{s.nome}</strong><small><MapPin size={13} /> {s.cidade} - {s.estado}</small></span>
                    <ArrowRight size={18} />
                  </button>
                </li>
              ))}
            </ul>
            <button className="btn" onClick={() => setCreating(true)}>Cadastrar outro vendedor</button>
          </>
        )}
        <p className="onb-foot">Os dados ficam salvos apenas neste navegador. Versão {APP_VERSION}</p>
      </section>
    </main>
  )
}