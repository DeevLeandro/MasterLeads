import { useEffect, useState } from 'react'
import { ShieldCheck, ChevronDown, ChevronUp, AlertTriangle } from 'lucide-react'
import { WHATSAPP_SAFETY_RULES } from '../../services/whatsappService'
import { read, write } from '../../services/storageService'
import { todayISO } from '../../utils/formatters'

const dailyKey = (storeId) => `store:${storeId}:waSent:${todayISO()}`
const DAILY_LIMIT = 40

export function WhatsAppGuidelines({ storeId }) {
  const [open, setOpen] = useState(false)
  const [sent, setSent] = useState(() => read(dailyKey(storeId), 0) || 0)

  // recarrega caso o dia mude
  useEffect(() => {
    setSent(read(dailyKey(storeId), 0) || 0)
  }, [storeId])

  const near = sent >= DAILY_LIMIT * 0.8
  const over = sent >= DAILY_LIMIT

  return (
    <section className="box wa-safety">
      <header className="wa-safety-head" onClick={() => setOpen((v) => !v)}>
        <div className="row" style={{ gap: 8, alignItems: 'center' }}>
          <ShieldCheck size={18} />
          <strong>Proteja seu WhatsApp</strong>
        </div>
        <div className="row" style={{ gap: 8, alignItems: 'center' }}>
          <span className={`wa-counter ${over ? 'danger' : near ? 'warn' : ''}`}>
            {sent} / {DAILY_LIMIT} hoje
          </span>
          {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </div>
      </header>

      {open && (
        <div className="wa-safety-body">
          <p className="muted" style={{ marginTop: 0 }}>
            Seguindo essas regras, seu número fica protegido. O objetivo é <strong>conversar</strong>, não disparar em massa.
          </p>
          <ul>
            {WHATSAPP_SAFETY_RULES.map((r, i) => (
              <li key={i}>
                <strong>{r.title}</strong>
                <br />
                <span className="muted">{r.detail}</span>
              </li>
            ))}
          </ul>
          {over && (
            <div className="notice notice-danger" style={{ marginTop: 12 }}>
              <AlertTriangle size={16} />
              <span>
                Você já abriu {sent} conversas hoje. Recomendamos <strong>parar por hoje</strong> e retomar amanhã.
                Continuar pode fazer o WhatsApp bloquear seu número.
              </span>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

/** Registra +1 envio no dia. Chamado quando o vendedor clica em "Abrir WhatsApp". */
export function registerWhatsAppOpen(storeId) {
  const key = dailyKey(storeId)
  const atual = read(key, 0) || 0
  write(key, atual + 1)
  return atual + 1
}