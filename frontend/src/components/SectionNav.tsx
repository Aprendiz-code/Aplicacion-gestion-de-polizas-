import type { LucideIcon } from 'lucide-react'
import { LayoutDashboard, Users, CarFront, Activity, ListTodo, BarChart3 } from 'lucide-react'

const sections: Array<{ key: string; Icon: LucideIcon; label: string }> = [
  { key: 'dashboard', Icon: LayoutDashboard, label: 'Inicio' },
  { key: 'clients', Icon: Users, label: 'Clientes' },
  { key: 'policies', Icon: CarFront, label: 'Pólizas' },
  { key: 'activity', Icon: Activity, label: 'Actividad' },
  { key: 'tasks', Icon: ListTodo, label: 'Tareas' },
  { key: 'analytics', Icon: BarChart3, label: 'Analítica' },
]

type SectionNavProps = {
  section: string
  setSection: (section: string) => void
  className?: string
  direction?: 'vertical' | 'horizontal'
}

export function SectionNav({
  section,
  setSection,
  className = '',
  direction = 'vertical',
}: SectionNavProps) {
  return (
    <div
      className={`rounded-3xl bg-slate-900/95 p-2 ${className} ${
        direction === 'horizontal' ? 'flex items-center gap-2 overflow-x-auto' : 'space-y-1.5'
      }`}
    >
      {sections.map(({ key, Icon, label }) => (
        <button
          type="button"
          key={key}
          onClick={() => setSection(key)}
          className={`group inline-flex ${
            direction === 'horizontal' ? 'min-w-[96px] justify-center' : 'w-full justify-start'
          } items-center gap-2 rounded-2xl px-3 py-2 text-sm font-medium transition focus:outline-none ${
            section === key
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-300 hover:bg-white/10 hover:text-white'
          }`}
        >
          <Icon size={16} />
          <span>{label}</span>
        </button>
      ))}
    </div>
  )
}
