import { ClipboardCheck, Mail, Truck } from 'lucide-react';
import { NavLink } from 'react-router-dom';

const links = [
  { to: '/sutran', label: 'Visitas SUTRAN', icon: Truck, end: true },
  { to: '/sutran/cartas', label: 'Cartas SUTRAN', icon: Mail, end: false },
  { to: '/sutran/presentados', label: 'Presentados en inspecciones', icon: ClipboardCheck, end: false },
];

export default function SutranNavigation() {
  return (
    <nav aria-label="Módulos de SUTRAN" className="flex gap-2 overflow-x-auto border border-slate-200 bg-white p-2 shadow-sm">
      {links.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) => `
            inline-flex shrink-0 items-center gap-2 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider transition-colors
            ${isActive ? 'bg-[#002855] text-white' : 'text-slate-600 hover:bg-orange-50 hover:text-[#002855]'}
          `}
        >
          <Icon size={15} />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
