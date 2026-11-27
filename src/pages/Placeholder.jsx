import { Hammer } from 'lucide-react'
import { EmptyState } from '../components/ui/EmptyState'

export default function Placeholder({ title, phase }) {
  return (
    <>
      <header className="page-head"><div><h1>{title}</h1></div></header>
      <div className="card"><EmptyState icon={Hammer} title="Módulo ainda não implementado" text={`Este módulo está planejado para a Fase ${phase}.`} /></div>
    </>
  )
}