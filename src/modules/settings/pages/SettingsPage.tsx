import { Link } from 'react-router-dom';
import {
  Activity,
  Building2,
  ChevronRight,
  MapPin,
  PlugZap,
  Server,
  Settings,
  ShieldCheck,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../../../app/providers/AuthContext';

type SettingsLink = {
  title: string;
  description: string;
  path: string;
  permission: string;
  icon: LucideIcon;
};

const settingsLinks: SettingsLink[] = [
  {
    title: 'Usuarios y Permisos',
    description: 'Administre las cuentas, los roles y los accesos al sistema.',
    path: '/users',
    permission: 'users',
    icon: Users,
  },
  {
    title: 'Sedes',
    description: 'Configure las sedes y sus datos operativos.',
    path: '/locations',
    permission: 'locations',
    icon: MapPin,
  },
  {
    title: 'Unidades de Negocio',
    description: 'Administre las unidades de negocio del sistema.',
    path: '/companies',
    permission: 'companies',
    icon: Building2,
  },
  {
    title: 'Servidores',
    description: 'Consulte y administre la información de los servidores.',
    path: '/servers',
    permission: 'servers',
    icon: Server,
  },
  {
    title: 'Diagnóstico del Sistema',
    description: 'Revise la conexión, las tablas y el estado general del sistema.',
    path: '/diagnostic',
    permission: 'diagnostic',
    icon: Activity,
  },
  {
    title: 'Prueba de Conexión',
    description: 'Verifique la configuración y el acceso a los datos.',
    path: '/connection-test',
    permission: 'connection-test',
    icon: PlugZap,
  },
];

export default function SettingsPage() {
  const { hasPermission } = useAuth();
  const availableLinks = settingsLinks.filter(link => hasPermission(link.permission));

  return (
    <div className="h-full overflow-y-auto bg-[#f8fafc] p-4 sm:p-6">
      <div className="border border-slate-200 bg-white shadow-sm">
        <div className="flex items-start gap-4 border-b border-slate-200 bg-[#002855] p-5 text-white sm:p-6">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-white/20 bg-white/10">
            <Settings size={22} />
          </div>
          <div>
            <h1 className="text-base font-semibold">Configuración del Sistema</h1>
            <p className="mt-1 text-[11px] leading-relaxed text-blue-100">
              Acceda a los ajustes existentes. Cada sección conserva sus propios permisos de acceso.
            </p>
          </div>
        </div>

        <div className="p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-2 text-[11px] text-slate-500">
            <ShieldCheck size={16} className="text-emerald-600" />
            Solo se muestran las secciones disponibles para su usuario.
          </div>

          {availableLinks.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {availableLinks.map(({ title, description, path, icon: Icon }) => (
                <Link
                  key={path}
                  to={path}
                  className="group flex min-h-[150px] flex-col border border-slate-200 bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-[#002855]/30 hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center bg-slate-100 text-[#002855] transition-colors group-hover:bg-[#002855] group-hover:text-white">
                      <Icon size={20} />
                    </div>
                    <ChevronRight size={18} className="text-slate-300 transition-transform group-hover:translate-x-1 group-hover:text-[#002855]" />
                  </div>
                  <h2 className="mt-4 text-[13px] font-semibold text-[#002855]">{title}</h2>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{description}</p>
                </Link>
              ))}
            </div>
          ) : (
            <div className="border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
              <ShieldCheck size={32} className="mx-auto text-slate-300" />
              <p className="mt-3 text-sm font-semibold text-slate-700">No hay secciones de configuración disponibles</p>
              <p className="mt-1 text-xs text-slate-500">Solicite los permisos necesarios al administrador del sistema.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
