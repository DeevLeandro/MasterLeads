import { useState } from 'react'
import { ShieldCheck, ChevronDown, ChevronUp } from 'lucide-react'
import { WHATSAPP_SAFETY_RULES } from '../../services/whatsappService'

export function WhatsAppGuidelines() {
  const [open, setOpen] = useState(false)

  return (
    <section className="box wa-safety">
      <header 
        className="wa-safety-head" 
        onClick={() => setOpen((v) => !v)}
        style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
      >
        <div className="row" style={{ gap: 8, alignItems: 'center' }}>
          <ShieldCheck size={18} />
          <strong>Dicas para proteger seu WhatsApp</strong>
        </div>
        <div className="row" style={{ gap: 8, alignItems: 'center' }}>
          {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </div>
      </header>

      {open && (
        <div className="wa-safety-body" style={{ marginTop: 12 }}>
          <p className="muted" style={{ marginTop: 0 }}>
            Seguindo essas regras, seu número fica protegido. O objetivo é <strong>conversar</strong>, não disparar em massa.
          </p>
          <ul style={{ paddingLeft: 16 }}>
            {WHATSAPP_SAFETY_RULES.map((r, i) => (
              <li key={i} style={{ marginBottom: 8 }}>
                <strong>{r.title}</strong>
                <br />
                <span className="muted" style={{ fontSize: '.85rem' }}>{r.detail}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}