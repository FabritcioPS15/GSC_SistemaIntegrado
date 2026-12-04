import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Users,
  MapPin,
  Building2,
  Server,
  BarChart3,
  FileText,
  Settings,
  Activity,
  ShieldCheck,
  Shield,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../../../aplicacion/proveedores/ContextoAutenticacion';

// Subpáginas integradas
import UsersPage from '../../usuarios/paginas/PaginaUsuarios';
import RoleManagement from '../../usuarios/componentes/GestionRoles';
import LocationsPage from '../../sedes/paginas/PaginaSedes';
import CompaniesPage from '../../empresas/paginas/PaginaEmpresas';
import ServersPage from '../../servidores/paginas/PaginaServidores';
import ReportsPage from '../../reportes/paginas/PaginaReportes';
import AuditPage from '../../auditorias/paginas/PaginaAuditoria';
import DiagnosticPanel from '../../../compartido/componentes/PanelDiagnostico';

interface ConfigTab {
  id: string;
  label: string;
  icon: LucideIcon;
  permission: string;
  description: string;
}

const CONFIG_TABS: ConfigTab[] = [
  {
    id: 'general',
    label: 'Resumen',
    icon: Settings,
    permission: 'settings',
    description: 'Panel general y accesos rápidos de configuración',
  },
  {
    id: 'usuarios',
    label: 'Usuarios',
    icon: Users,
    permission: 'users',
    description: 'Gestión de cuentas y personal del sistema',
  },
  {
    id: 'roles',
    label: 'Roles y Permisos',
    icon: Shield,
    permission: 'users',
    description: 'Creación de roles, personalización de colores y matriz de permisos',
  },
  {
    id: 'sedes',
    label: 'Sedes',
    icon: MapPin,
    permission: 'locations',
    description: 'Administración de sedes operativas y locales',
  },
  {
    id: 'empresas',
    label: 'Unidades de Negocio',
    icon: Building2,
    permission: 'companies',
    description: 'Estructura empresarial y unidades de negocio',
  },
  {
    id: 'servidores',
    label: 'Servidores',
    icon: Server,
    permission: 'servers',
    description: 'Monitoreo e inventario de servidores e infraestructura',
  },
  {
    id: 'reportes',
    label: 'Reportes',
    icon: BarChart3,
    permission: 'reports',
    description: 'Reportes consolidados y estadísticas del sistema',
  },
  {
    id: 'auditoria',
    label: 'Auditoría',
    icon: FileText,
    permission: 'audit',
    description: 'Trazabilidad y registro de actividades del sistema',
  },
  {
    id: 'diagnostico',
    label: 'Diagnóstico',
    icon: Activity,
    permission: 'diagnostic',
    description: 'Estado de conexión y salud del sistema',
  },
];

export default function PaginaConfiguracion() {
  const { hasPermission } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  // Filtrar pestañas a las que el usuario tiene acceso
  const availableTabs = CONFIG_TABS.filter(tab => {
    if (tab.permission === 'settings') return hasPermission('settings');
    if (tab.id === 'diagnostico') return hasPermission('diagnostic') || hasPermission('settings');
    return hasPermission(tab.permission);
  });

  const initialTab = searchParams.get('tab') || 'general';
  const [activeTab, setActiveTab] = useState<string>(() => {
    const exists = availableTabs.some(t => t.id === initialTab);
    return exists ? initialTab : (availableTabs[0]?.id || 'general');
  });

  // Sincronizar URL cuando cambia la pestaña
  const handleSelectTab = (tabId: string) => {
    setActiveTab(tabId);
    if (tabId === 'general') {
      searchParams.delete('tab');
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ tab: tabId }, { replace: true });
    }
  };

  useEffect(() => {
    const tabFromUrl = searchParams.get('tab');
    if (tabFromUrl && availableTabs.some(t => t.id === tabFromUrl)) {
      setActiveTab(tabFromUrl);
      return;
    }
    if (!availableTabs.some(t => t.id === activeTab)) {
      setActiveTab(availableTabs[0]?.id || 'general');
    }
  }, [searchParams, availableTabs, activeTab]);

  const currentTabInfo = CONFIG_TABS.find(t => t.id === activeTab);

  return (
    <div className="flex flex-col h-full bg-slate-50 min-h-screen">
      {/* ── Cabecera de Configuración ── */}
      <div className="bg-slate-900 border-b border-slate-800 shrink-0 text-white shadow-sm">
        <div className="px-4 sm:px-6 pt-5 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-500/10 border border-orange-500/20 text-orange-400">
                <Settings size={20} />
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-bold text-white tracking-tight flex items-center gap-2">
                  Configuración del Sistema
                </h1>
                <p className="text-xs text-slate-400">
                  {currentTabInfo?.description || 'Administración global, seguridad y parámetros del sistema'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-400 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700/50">
              <ShieldCheck size={14} className="text-emerald-400" />
              <span>Accesos validados por roles</span>
            </div>
          </div>
        </div>

        {/* ── Barra de Pestañas (Horizontal Scrollable) ── */}
        <div className="px-4 sm:px-6 overflow-x-auto scrollbar-none flex gap-1 border-t border-slate-800/80">
          {availableTabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectTab(tab.id)}
                className={`
                  flex items-center gap-2 px-3.5 py-3 text-xs font-medium whitespace-nowrap transition-all border-b-2
                  ${isActive
                    ? 'border-orange-500 text-orange-400 font-semibold bg-slate-800/40'
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/20'}
                `}
              >
                <Icon size={15} className={isActive ? 'text-orange-400' : 'text-slate-500'} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Contenido de la pestaña activa ── */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === 'general' && (
          <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-1">
                Módulos de Configuración
              </h2>
              <p className="text-xs text-slate-500 mb-5">
                Seleccione cualquiera de los módulos para gestionar parámetros, catálogos y accesos:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {availableTabs
                  .filter(tab => tab.id !== 'general')
                  .map(tab => {
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => handleSelectTab(tab.id)}
                        className="group flex flex-col text-left p-4 rounded-xl border border-slate-200 bg-white hover:border-orange-500/40 hover:shadow-md transition-all hover:-translate-y-0.5"
                      >
                        <div className="flex items-center justify-between w-full mb-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-500/10 text-orange-500 group-hover:bg-orange-500 group-hover:text-white transition-colors">
                            <Icon size={20} />
                          </div>
                          <span className="text-xs font-semibold text-orange-600 opacity-0 group-hover:opacity-100 transition-opacity">
                            Abrir →
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-slate-800 group-hover:text-orange-600 transition-colors">
                          {tab.label}
                        </h3>
                        <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                          {tab.description}
                        </p>
                      </button>
                    );
                  })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'usuarios' && hasPermission('users') && (
          <div className="h-full">
            <UsersPage />
          </div>
        )}

        {activeTab === 'roles' && hasPermission('users') && (
          <div className="p-4 sm:p-6 max-w-7xl mx-auto">
            <RoleManagement canEdit={hasPermission('users')} />
          </div>
        )}

        {activeTab === 'sedes' && hasPermission('locations') && (
          <div className="h-full">
            <LocationsPage />
          </div>
        )}

        {activeTab === 'empresas' && hasPermission('companies') && (
          <div className="h-full">
            <CompaniesPage />
          </div>
        )}

        {activeTab === 'servidores' && hasPermission('servers') && (
          <div className="h-full">
            <ServersPage />
          </div>
        )}

        {activeTab === 'reportes' && hasPermission('reports') && (
          <div className="h-full">
            <ReportsPage />
          </div>
        )}

        {activeTab === 'auditoria' && hasPermission('audit') && (
          <div className="h-full">
            <AuditPage />
          </div>
        )}

        {activeTab === 'diagnostico' && (hasPermission('diagnostic') || hasPermission('settings')) && (
          <div className="p-4 sm:p-6 max-w-7xl mx-auto">
            <DiagnosticPanel />
          </div>
        )}
      </div>
    </div>
  );
}
