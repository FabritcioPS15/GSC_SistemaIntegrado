/**
 * Sidebar de navegación.
 *
 * CÓMO AGREGAR UNA NUEVA SECCIÓN/MENÚ:
 * 1. Agrega el item en el array `sections` (línea ~120)
 * 2. Agrega la ruta en App.tsx con <Route>
 * 3. Asigna el permiso correspondiente en Supabase (tabla user_permissions)
 *
 * ESTRUCTURA:
 * - sections → items → (submenu)
 * - Cada item tiene: id (permiso), label, icon, path, hasSubmenu, submenu[]
 * - Los permisos se validan con hasPermission(item.id)
 *
 * TIP: Íconos de lucide-react. Si no existe, usa react-icons/gi.
 */

import { useState, useEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Wrench,
  Users,
  MapPin,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Ticket,
  ClipboardList,
  Building,
  Key,
  Car,
  FileText,
  Award,
  FileCheck,
  BarChart3,
  FolderOpen,
  ExternalLink,
  LayoutGrid,
  Activity,
  Briefcase,
  Settings
} from 'lucide-react';
import { GiCctvCamera } from 'react-icons/gi';
import { Trash2 } from 'lucide-react';
import { GrServerCluster } from 'react-icons/gr';
import { useAuth } from '../providers/AuthContext';
import SutranIcon from './SutranIcon';

interface SubmenuItem {
  id: string;
  label: string;
  path: string;
  hasSubmenu?: boolean;
  submenu?: SubmenuItem[];
  /** Los items estructurales no muestran el botón de eliminar. */
  noDelete?: boolean;
  /** Si es true, el item se abre en una nueva pestaña (enlace externo). */
  external?: boolean;
  permissionId?: string;
}

interface MenuItem {
  id: string;
  label: string;
  icon: React.ElementType;
  path: string;
  hasSubmenu?: boolean;
  submenu?: SubmenuItem[];
  /** Si es true, el item se abre en una nueva pestaña (enlace externo). */
  external?: boolean;
  permissionId?: string;
}

interface Section {
  title: string;
  icon: React.ElementType;
  items: MenuItem[];
}

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export default function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }: SidebarProps) {
  // State for dynamic checklist items allowing deletion
  const [checklistItems, setChecklistItems] = useState<SubmenuItem[]>([
    { id: 'checklist-all', label: 'Ver Todo', path: '/checklist/all' },
    { id: 'checklist-escon', label: 'ESCON', path: '/checklist/escon' },
    { id: 'checklist-ecsal', label: 'ECSAL', path: '/checklist/ecsal' },
    { id: 'checklist-citv', label: 'CITV', path: '/checklist/citv' },
    { id: 'checklist-comentarios', label: 'Comentarios', path: '/checklist/comentarios', permissionId: 'checklist', noDelete: true },
  ]);

  const handleDeleteChecklistItem = (id: string) => {
    setChecklistItems(prev => prev.filter(item => item.id !== id));
  };
  const { hasPermission } = useAuth();
  const [openSubmenus, setOpenSubmenus] = useState<Set<string>>(new Set());
  const [closedSections, setClosedSections] = useState<Set<string>>(() => {
    try {
      const stored = localStorage.getItem('gsc-sidebar-closed-sections');
      return new Set<string>(stored ? JSON.parse(stored) : []);
    } catch {
      return new Set<string>();
    }
  });

  const toggleSection = (title: string) => {
    setClosedSections(prev => {
      const next = new Set(prev);
      if (next.has(title)) next.delete(title);
      else next.add(title);
      try {
        localStorage.setItem('gsc-sidebar-closed-sections', JSON.stringify([...next]));
      } catch {
        // Si el navegador bloquea el almacenamiento, el estado sigue funcionando en memoria.
      }
      return next;
    });
  };
  const location = useLocation();
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);
  const [menuTop, setMenuTop] = useState<number>(0);
  const [adjustedTop, setAdjustedTop] = useState(0);
  const subMenuRef = useRef<HTMLDivElement>(null);
  const closeTimeoutRef = useRef<NodeJS.Timeout>();

  const toggleSubmenu = (itemId: string, e: React.MouseEvent) => {
    if (collapsed && window.innerWidth >= 1024) return;

    e.preventDefault();
    const next = new Set(openSubmenus);
    if (next.has(itemId)) next.delete(itemId);
    else next.add(itemId);
    setOpenSubmenus(next);
  };

  const handleMouseEnter = (itemId: string, e: React.MouseEvent) => {
    if (window.innerWidth >= 768) {
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      setMenuTop(rect.top);
      setHoveredItem(itemId);
    }
  };

  const handleMouseLeave = () => {
    if (window.innerWidth >= 1024) {
      closeTimeoutRef.current = setTimeout(() => {
        setHoveredItem(null);
      }, 200);
    }
  };

  useEffect(() => {
    if (hoveredItem && subMenuRef.current) {
      const rect = subMenuRef.current.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      let top = menuTop;
      if (top + rect.height > viewportHeight) {
        top = viewportHeight - rect.height - 10;
      }
      if (top < 10) top = 10;
      setAdjustedTop(top);
    }
  }, [hoveredItem, menuTop]);

  const sections: Section[] = [
    {
      title: 'Principal',
      icon: LayoutGrid,
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/' },
        {
          id: 'tickets',
          label: 'Mesa de Ayuda',
          icon: Ticket,
          path: '/tickets',
          hasSubmenu: true,
          submenu: [
            { id: 'tickets-dashboard', label: 'Dashboard General', path: '/tickets/dashboard' },
            { id: 'tickets-mine', label: 'Mis tickets', path: '/tickets/mine' },
            { id: 'tickets-reports', label: 'Reportes', path: '/tickets/reports' },
            { id: 'tickets-history', label: 'Historial de Tickets', path: '/tickets/history' },
          ]
        },
        {
          id: 'checklist',
          label: 'Checklist',
          icon: ClipboardList,
          path: '/checklist',
          hasSubmenu: true,
          submenu: [
            { id: 'checklist-all', label: 'Ver Todo', path: '/checklist/all' },
            { id: 'checklist-escon', label: 'ESCON', path: '/checklist/escon' },
            { id: 'checklist-ecsal', label: 'ECSAL', path: '/checklist/ecsal' },
            { id: 'checklist-citv', label: 'CITV', path: '/checklist/citv' },
            { id: 'checklist-comentarios', label: 'Comentarios', path: '/checklist/comentarios', permissionId: 'checklist', noDelete: true },
          ]
        },
      ]
    },
    {
      title: 'Operativo',
      icon: Activity,
      items: [
        {
          id: 'inventory',
          label: 'Inventario',
          icon: Package,
          path: '/inventory',
          hasSubmenu: true,
          submenu: [
            { id: 'inventory-all', label: 'Ver Todo', path: '/inventory/all' },
            { id: 'inventory-tecnologia', label: 'Tecnología', path: '/inventory/tecnologia' },
            { id: 'inventory-seguridad-control', label: 'Seguridad y Control', path: '/inventory/seguridad-control' },
            { id: 'inventory-equipos-operativos', label: 'Equipos de Línea', path: '/inventory/equipos-operativos' },
            { id: 'inventory-mobiliario', label: 'Mobiliario', path: '/inventory/mobiliario' },
            { id: 'inventory-utiles-suministros', label: 'Útiles y Suministros', path: '/inventory/utiles-suministros' },
          ]
        },
        {
          id: 'cameras',
          label: 'Cámaras',
          icon: GiCctvCamera,
          path: '/cameras',
          hasSubmenu: true,
          submenu: [
            { id: 'cameras-all', label: 'Ver Todo', path: '/cameras/all' },
            { id: 'cameras-revision', label: 'Revisión', path: '/cameras/revision' },
            { id: 'cameras-escuela', label: 'Escuela', path: '/cameras/escuela' },
            { id: 'cameras-policlinico', label: 'Policlínico', path: '/cameras/policlinico' },
            { id: 'cameras-circuito', label: 'Circuito', path: '/cameras/circuito' },
            { id: 'cameras-disks', label: 'Discos Extraídos', path: '/cameras/disks' },
          ]
        },
        { id: 'maintenance', label: 'Mantenimiento', icon: Wrench, path: '/maintenance' },
        { id: 'flota-vehicular', label: 'Flota Vehicular', icon: Car, path: '/flota-vehicular' },
        { id: 'requests', label: 'Solicitudes', icon: FileCheck, path: '/requests' },
      ]
    },
    {
      title: 'SUTRAN',
      icon: SutranIcon,
      items: [
        {
          id: 'sutran',
          label: 'SUTRAN',
          icon: SutranIcon,
          path: '/sutran',
          hasSubmenu: true,
          submenu: [
            { id: 'sutran-visits', label: 'Visitas de Sutran', path: '/sutran', permissionId: 'sutran' },
            { id: 'sutran-letters', label: 'Cartas SUTRAN', path: '/sutran/cartas', permissionId: 'sutran' },
            { id: 'sutran-presentations', label: 'Presentados en inspecciones', path: '/sutran/presentados', permissionId: 'sutran' },
          ],
        },
        {
          id: 'sutran-folder',
          label: 'Folders SUTRAN',
          icon: FolderOpen,
          path: '#',
          permissionId: 'sutran',
          hasSubmenu: true,
          submenu: [
            {
              id: 'folder-ecsal',
              label: 'ECSAL',
              path: 'https://docs.google.com/spreadsheets/d/14Y03Rte9okL6lrqmgvBi2cJOVrQSGry9ALHskKlC_jo/edit?gid=1923023795#gid=1923023795',
              permissionId: 'sutran',
              external: true,
            },
            {
              id: 'folder-escon',
              label: 'ESCON',
              path: 'https://docs.google.com/spreadsheets/d/1q9VILTgU3sQey9pJpHbvvbMwMytrLF1gai-LLe8ZAfs/edit?gid=847590788#gid=847590788',
              permissionId: 'sutran',
              external: true,
            },
          ],
        },
        { id: 'mtc', label: 'MTC Accesos', icon: Key, path: '/mtc' },
        { id: 'titulos-habilitantes', label: 'Títulos Habilitantes', icon: Award, path: '/titulos-habilitantes' },
      ]
    },
    {
      title: 'Administrativo',
      icon: Briefcase,
      items: [
        { id: 'users', label: 'Usuarios', icon: Users, path: '/users' },
        { id: 'locations', label: 'Sedes', icon: MapPin, path: '/locations' },
        { id: 'companies', label: 'Unidades de Negocio', icon: Building, path: '/companies' },
        { id: 'servers', label: 'Servidores', icon: GrServerCluster, path: '/servers' },
      ]
    },
    {
      title: 'Sistema',
      icon: Settings,
      items: [
        { id: 'reports', label: 'Reportes', icon: BarChart3, path: '/reports' },
        { id: 'settings', label: 'Configuración', icon: Settings, path: '/settings' },
        { id: 'audit', label: 'Auditoría', icon: FileText, path: '/audit' },
      ]
    }
  ];

  const getVisibleSubmenu = (item: MenuItem) => {
    const items = item.id === 'checklist' ? checklistItems : item.submenu ?? [];
    return items.filter(sub => hasPermission(sub.permissionId ?? sub.id));
  };

  const isPathActive = (path: string) => {
    if (path === '/' && location.pathname !== '/') return false;
    return location.pathname.startsWith(path);
  };

  return (
    <>
      <style>
        {`
          .sidebar-scroll::-webkit-scrollbar { width: 4px; }
          .sidebar-scroll::-webkit-scrollbar-track { background: transparent; }
          .sidebar-scroll::-webkit-scrollbar-thumb { background: rgba(255, 237, 213, 0.1); border-radius: 4px; }
          @keyframes spin-slow { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
          .animate-spin-slow { animation: spin-slow 12s linear infinite; }
          .submenu-transition { transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); }
          @keyframes sidebar-open {
            from { opacity: 0; transform: translateX(-8px); }
            to { opacity: 1; transform: translateX(0); }
          }
          .sidebar-open { animation: sidebar-open 220ms cubic-bezier(0.4, 0, 0.2, 1) both; }
        `}
      </style>

      {mobileOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] lg:hidden" onClick={onCloseMobile} />
      )}

      <aside
        className={`
          ${collapsed ? 'w-20' : 'w-72'}
          bg-black text-stone-300 h-screen transition-[width,transform] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] fixed left-0 top-0 z-[110] flex flex-col shadow-2xl overflow-hidden
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        <div className="h-16 flex items-center justify-between px-4 border-b border-orange-100/5 shrink-0 overflow-hidden">
          {!collapsed && (
            <div className="flex items-center justify-center transition-opacity duration-300 w-full animate-in fade-in zoom-in-95 duration-200">
              <img src="/Enblanco.png" alt="Logo" className="h-12 object-contain" />
            </div>
          )}

          <div className={`relative hidden lg:block ${collapsed ? 'mx-auto' : ''}`}>
            <button
              onClick={onToggleCollapse}
              className="p-1.5 rounded-md transition-colors text-stone-500 hover:text-orange-100 hover:bg-orange-400/5"
            >
              {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
            </button>
          </div>
        </div>

        <div className={`flex-1 overflow-y-auto sidebar-scroll py-2 flex flex-col ${collapsed ? '' : 'sidebar-open'}`}>
          {sections.map(section => {
            const filteredItems = section.items.filter(item => {
              if (hasPermission(item.permissionId ?? item.id)) return true;
              return item.hasSubmenu && getVisibleSubmenu(item).length > 0;
            });

            if (filteredItems.length === 0) return null;

            const isClosed = closedSections.has(section.title);
            const sectionHasActive = filteredItems.some(item => !item.external && isPathActive(item.path));
            const SectionIcon = section.icon;

            return (
              <div key={section.title} className="mb-1 last:mb-0 px-2">
                {collapsed ? (
                  <div
                    className="flex items-center justify-center py-2 animate-in fade-in zoom-in-90 duration-150"
                    title={section.title}
                  >
                    <SectionIcon size={16} className={sectionHasActive ? 'text-orange-400' : 'text-stone-600'} />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleSection(section.title)}
                    aria-expanded={!isClosed}
                    className="group/section flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-orange-500/50"
                  >
                    <span
                      className={`h-px flex-1 transition-colors duration-150 ${isClosed ? 'bg-stone-800' : 'bg-stone-700 group-hover/section:bg-orange-200/20'}`}
                    />
                    <span
                      className={`whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors duration-150 ${isClosed && sectionHasActive ? 'text-orange-100' : 'text-stone-300 group-hover/section:text-orange-100'}`}
                    >
                      {section.title}
                    </span>
                    {isClosed && sectionHasActive && (
                      <span className="h-1 w-1 shrink-0 rounded-full bg-orange-400" />
                    )}
                    <ChevronDown
                      size={10}
                      className={`shrink-0 text-stone-600 transition-transform duration-150 group-hover/section:text-orange-200/60 ${isClosed ? '-rotate-90' : ''}`}
                    />
                    <span
                      className={`h-px flex-1 transition-colors duration-150 ${isClosed ? 'bg-stone-800' : 'bg-stone-700 group-hover/section:bg-orange-200/20'}`}
                    />
                  </button>
                )}
                {(!isClosed || collapsed) && (
                  <div className="space-y-0">
                    {filteredItems.map(item => {
                      const Icon = item.icon;
                      const submenu = getVisibleSubmenu(item);

                      if (item.external) {
                        return (
                          <div key={item.id} className="relative">
                            <a
                              href={item.path}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={collapsed ? item.label : undefined}
                              aria-label={collapsed ? item.label : undefined}
                              onClick={() => { if (window.innerWidth < 1024) onCloseMobile?.(); }}
                              className={`
                              relative flex items-center gap-2.5 px-3 py-2 rounded-md transition-colors duration-150 group/link
                              text-stone-400 hover:text-orange-50 hover:bg-orange-400/5
                              ${collapsed ? 'justify-center px-0 h-11' : ''}
                            `}
                            >
                              <Icon
                                size={collapsed ? 22 : 18}
                                className="shrink-0 text-stone-500 transition-colors duration-150 group-hover/link:text-orange-300"
                              />
                              {!collapsed && (
                                <>
                                  <span className="text-[14px] font-normal flex-1 truncate">
                                    {item.label}
                                  </span>
                                  <ExternalLink size={12} className="opacity-40 group-hover/link:opacity-80" />
                                </>
                              )}
                            </a>
                          </div>
                        );
                      }

                      const isActive = isPathActive(item.path);
                      const isSubmenuOpen = openSubmenus.has(item.id);

                      return (
                        <div key={item.id} className="relative">
                          <NavLink
                            to={item.path}
                            title={collapsed ? item.label : undefined}
                            aria-label={collapsed ? item.label : undefined}
                            onMouseEnter={(e) => handleMouseEnter(item.id, e)}
                            onMouseLeave={handleMouseLeave}
                            onClick={(e) => {
                              if (item.hasSubmenu) {
                                if (collapsed) {
                                  e.preventDefault();
                                  const rect = e.currentTarget.getBoundingClientRect();
                                  setMenuTop(rect.top);
                                  setHoveredItem(item.id);
                                } else {
                                  toggleSubmenu(item.id, e);
                                }
                              } else {
                                if (window.innerWidth < 1024) onCloseMobile?.();
                                setHoveredItem(null);
                              }
                            }}
                            className={({ isActive }) => `
                            relative flex items-center gap-2.5 px-3 py-2 rounded-md transition-colors duration-150 group/link
                            ${isActive
                                ? 'bg-gradient-to-r from-orange-500/20 via-orange-500/10 to-transparent text-orange-50 font-medium'
                                : 'text-stone-400 hover:text-orange-50 hover:bg-orange-400/5'}
                            ${collapsed ? 'justify-center px-0 h-11' : ''}
                          `}
                          >
                            {/* Icon */}
                            <Icon
                              size={collapsed ? 22 : 18}
                              className={`shrink-0 transition-colors duration-150 ${isActive ? 'text-amber-300' : 'text-stone-500 group-hover/link:text-amber-300'}`}
                            />

                            {!collapsed && (
                              <>
                                <span className="text-[14px] font-normal flex-1 truncate">
                                  {item.label}
                                </span>
                                {item.hasSubmenu && (
                                  <ChevronRight
                                    size={14}
                                    className={`transition-transform duration-150 opacity-40 group-hover/link:opacity-80 ${isSubmenuOpen ? 'rotate-90' : ''}`}
                                  />
                                )}
                              </>
                            )}

                            {/* Minimal Active Indicator */}
                            {isActive && !collapsed && (
                              <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-amber-400 rounded-r-full" />
                            )}
                          </NavLink>

                          {/* Hover Flyout for Collapsed Mode */}
                          {collapsed && hoveredItem === item.id && item.hasSubmenu && (
                            <div
                              ref={subMenuRef}
                              onMouseEnter={() => {
                                if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
                                setHoveredItem(item.id);
                              }}
                              onMouseLeave={handleMouseLeave}
                              className="fixed left-[72px] w-60 bg-black border border-stone-200/10 rounded-lg shadow-xl z-[999] py-2 animate-in fade-in slide-in-from-left-2 duration-150 backdrop-blur-sm"
                              style={{ top: adjustedTop }}
                            >
                              <div className="px-3 py-1.5 border-b border-orange-100/5 mb-1">
                                <span className="text-[10px] font-medium text-orange-100/50 uppercase tracking-[0.16em]">{item.label}</span>
                              </div>
                              <div className="px-2 space-y-1">
                                {submenu.map(sub => (
                                  <div key={sub.id} className={`flex items-center rounded-md hover:bg-orange-400/5 ${item.id === 'checklist' && !sub.noDelete ? 'justify-between' : ''}`}>
                                    {sub.external ? (
                                      <a
                                        href={sub.path}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex flex-1 items-center gap-2.5 px-3 py-1.5 text-[13px] font-normal text-stone-400 hover:text-orange-50 transition-colors"
                                      >
                                        <div className="w-1 h-1 rounded-full bg-stone-600" />
                                        {sub.label}
                                        <ExternalLink size={12} className="ml-auto opacity-40" />
                                      </a>
                                    ) : (
                                      <NavLink
                                        to={sub.path}
                                        className={({ isActive }) => `
                                          flex flex-1 items-center gap-2.5 px-3 py-1.5 text-[13px] font-normal transition-colors
                                          ${isActive ? 'bg-orange-500/15 text-orange-50' : 'text-stone-400 hover:text-orange-50'}
                                        `}
                                      >
                                        <div className={`w-1 h-1 rounded-full ${sub.path === location.pathname ? 'bg-orange-400' : 'bg-stone-600'}`} />
                                        {sub.label}
                                      </NavLink>
                                    )}
                                    {item.id === 'checklist' && !sub.noDelete && (
                                      <button
                                        onClick={(e) => { e.stopPropagation(); e.preventDefault(); handleDeleteChecklistItem(sub.id); }}
                                        className="p-1 hover:text-red-400"
                                        aria-label={`Eliminar ${sub.label}`}
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* ACCORDION (Expanded Mode) - Con Efecto Flotante */}
                          {item.hasSubmenu && !collapsed && (
                            <div className={`overflow-hidden transition-[max-height,opacity] duration-200 ease-in-out ${isSubmenuOpen ? 'max-h-[500px] mt-0.5 mb-1 opacity-100' : 'max-h-0 opacity-0'}`}>
                              <div className="bg-white/[0.02] rounded-lg py-1 border border-stone-200/5">
                                {submenu.map(sub => (
                                  <div key={sub.id} className={`flex items-center rounded-md hover:bg-orange-400/5 ${item.id === 'checklist' && !sub.noDelete ? 'justify-between' : ''}`}>
                                    {sub.external ? (
                                      <a
                                        href={sub.path}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={() => window.innerWidth < 1024 && onCloseMobile?.()}
                                        className="relative flex flex-1 items-center gap-2.5 px-3 py-1.5 text-[13px] font-normal rounded-md transition-colors text-stone-400 hover:text-orange-50"
                                      >
                                        <div className="w-1 h-1 rounded-full bg-stone-600" />
                                        {sub.label}
                                        <ExternalLink size={12} className="ml-auto opacity-40" />
                                      </a>
                                    ) : (
                                      <NavLink
                                        to={sub.path}
                                        onClick={() => window.innerWidth < 1024 && onCloseMobile?.()}
                                        className={({ isActive }) => `
                                          relative flex flex-1 items-center gap-2.5 px-3 py-1.5 text-[13px] font-normal rounded-md transition-colors
                                          ${isActive
                                            ? 'text-orange-50 bg-orange-500/15 font-medium'
                                            : 'text-stone-400 hover:text-orange-50'}
                                        `}
                                      >
                                        <div className={`w-1 h-1 rounded-full transition-colors ${isActive ? 'bg-orange-400' : 'bg-stone-600'}`} />
                                        {sub.label}
                                      </NavLink>
                                    )}
                                    {item.id === 'checklist' && !sub.noDelete && (
                                      <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); handleDeleteChecklistItem(sub.id); }}
                                        className="p-1 text-stone-600 hover:text-red-400"
                                        aria-label={`Eliminar ${sub.label}`}
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </aside>
    </>
  );
}
