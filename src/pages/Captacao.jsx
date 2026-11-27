import { Hammer } from 'lucide-react'
import { EmptyState } from '../components/ui/EmptyState'

export default function Captacao() {
  return (
    <main className="onb"><section className="onb-card">
      <EmptyState icon={Hammer} title="Raio-X do plano" text="Esta página pública será implementada na Fase 3." />
    </section></main>
  )
}