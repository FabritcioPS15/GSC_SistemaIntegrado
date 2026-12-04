/**
 * Sidebar de navegación.
 *
 * CÓMO AGREGAR UNA NUEVA SECCIÓN/MENÚ:
 * 1. Agrega el item en el array `sections` (línea ~160) o en `systemItems` (fondo fijo)
 * 2. Agrega la ruta en Aplicacion.tsx con <Route>
 * 3. Asigna el permiso correspondiente en Supabase (tabla user_permissions)
 *
 * ESTRUCTURA:
 * - sections        → items → (submenu)   [zona scrollable]
 * - systemItems     → items fijos al fondo [zona fija inferior]
 *
 * TIP: Íconos de lucide-react. Si no existe, usa react-icons/gi.
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Wrench,
  MapPin,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Ticket,
  ClipboardList,
  Key,
  Car,
  Award,
  FileCheck,
  FolderOpen,
  ExternalLink,
  LayoutGrid,
  Activity,
  Settings,
} from 'lucide-react';
import { GiCctvCamera } from 'react-icons/gi';
import { useAuth } from '../proveedores/ContextoAutenticacion';
import { useAllowedLocations } from '../../compartido/ganchos/useSedesPermitidas';
import { supabase } from '../../compartido/servicios/supabase';
import SutranIcon from './IconoSutran';

// ─── Tipos ────────────────────────────────────────────────────────────────────
interface SubmenuItem {
  id: string;
  label: string;
  path: string;
  external?: boolean;
  permissionId?: string;
  /** Si está definido, el ítem solo se muestra cuando alguna sede permitida tiene este `locations.type` */
  locationType?: string;
}

interface MenuItem {
  id: string;
  label: string;
  icon: React.ElementType;
  path: string;
  hasSubmenu?: boolean;
  submenu?: SubmenuItem[];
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

interface FlyoutState {
  itemId: string;
  top: number;
}

// ─── Componente ───────────────────────────────────────────────────────────────
export default function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }: SidebarProps) {
  const { hasPermission } = useAuth();
  const allowedLocations = useAllowedLocations();
  const location = useLocation();
  const navigate = useNavigate();

  // Tipos de sede (revision/escuela/policlinico/circuito) permitidos para el usuario.
  // null = acceso total (sin restricción por rubro en el menú)
  const [allowedLocationTypes, setAllowedLocationTypes] = useState<Set<string> | null>(null);

  useEffect(() => {
    if (allowedLocations === null) {
      setAllowedLocationTypes(null);
      return;
    }
    if (allowedLocations.length === 0) {
      setAllowedLocationTypes(new Set());
      return;
    }
    let vivo = true;
    (async () => {
      const { data } = await supabase
        .from('locations')
        .select('type')
        .in('id', allowedLocations);
      if (vivo && data) {
        setAllowedLocationTypes(new Set(data.map((l: any) => l.type).filter(Boolean)));
      }
    })();
    return () => { vivo = false; };
  }, [allowedLocations]);

  // Acordeón (modo expandido)
  const [openSubmenus, setOpenSubmenus] = useState<Set<string>>(new Set());
  const toggleSubmenu = (itemId: string) =>
    setOpenSubmenus(prev => {
      const next = new Set(prev);
      next.has(itemId) ? next.delete(itemId) : next.add(itemId);
      return next;
    });

  // Secciones colapsables (modo expandido)
  const [closedSections, setClosedSections] = useState<Set<string>>(() => {
    try {
      const stored = localStorage.getItem('gsc-sidebar-closed-sections');
      return new Set<string>(stored ? JSON.parse(stored) : []);
    } catch { return new Set<string>(); }
  });
  const toggleSection = (title: string) =>
    setClosedSections(prev => {
      const next = new Set(prev);
      next.has(title) ? next.delete(title) : next.add(title);
      try { localStorage.setItem('gsc-sidebar-closed-sections', JSON.stringify([...next])); } catch { /* noop */ }
      return next;
    });

  // ── Flyout (modo colapsado) ──────────────────────────────────────────────
  const [flyout, setFlyout] = useState<FlyoutState | null>(null);
  const [flyoutAdjustedTop, setFlyoutAdjustedTop] = useState(0);
  const flyoutRef = useRef<HTMLDivElement>(null);
  const hoverLeaveTimer = useRef<ReturnType<typeof setTimeout>>();

  const closeFlyout = useCallback(() => {
    if (hoverLeaveTimer.current) clearTimeout(hoverLeaveTimer.current);
    setFlyout(null);
  }, []);

  const openFlyout = useCallback((itemId: string, triggerRect: DOMRect) => {
    if (hoverLeaveTimer.current) clearTimeout(hoverLeaveTimer.current);
    setFlyout({ itemId, top: triggerRect.top });
  }, []);

  useEffect(() => {
    if (!flyout || !flyoutRef.current) return;
    const rect = flyoutRef.current.getBoundingClientRect();
    const vh = window.innerHeight;
    let top = flyout.top;
    if (top + rect.height > vh - 10) top = vh - rect.height - 10;
    if (top < 10) top = 10;
    setFlyoutAdjustedTop(top);
  }, [flyout]);

  useEffect(() => {
    if (!collapsed) { setFlyout(null); return; }
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('[data-sidebar-flyout]') && !target.closest('[data-sidebar-trigger]'))
        closeFlyout();
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [collapsed, closeFlyout]);

  useEffect(() => { closeFlyout(); }, [location.pathname, closeFlyout]);

  // ── Datos de navegación (zona scrollable) ────────────────────────────────
  const sections: Section[] = [
    {
      title: 'Principal',
      icon: LayoutGrid,
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/' },
        {
          id: 'tickets', label: 'Mesa de Ayuda', icon: Ticket, path: '/tickets', hasSubmenu: true,
          submenu: [
            { id: 'tickets-dashboard', label: 'Dashboard General',   path: '/tickets/dashboard' },
            { id: 'tickets-mine',      label: 'Mis tickets',         path: '/tickets/mine' },
            { id: 'tickets-reports',   label: 'Reportes',            path: '/tickets/reports' },
            { id: 'tickets-history',   label: 'Historial de Tickets',path: '/tickets/history' },
          ],
        },
        {
          id: 'checklist', label: 'Checklist', icon: ClipboardList, path: '/checklist', hasSubmenu: true,
          submenu: [
            { id: 'checklist-all',         label: 'Ver Todo',    path: '/checklist/all' },
            { id: 'checklist-escon',       label: 'ESCON',       path: '/checklist/escon',       locationType: 'escuela_conductores' },
            { id: 'checklist-ecsal',       label: 'ECSAL',       path: '/checklist/ecsal',       locationType: 'policlinico' },
            { id: 'checklist-citv',        label: 'CITV',        path: '/checklist/citv',        locationType: 'revision' },
            { id: 'checklist-comentarios', label: 'Comentarios', path: '/checklist/comentarios', permissionId: 'checklist' },
          ],
        },
      ],
    },
    {
      title: 'Operativo',
      icon: Activity,
      items: [
        {
          id: 'inventory', label: 'Inventario', icon: Package, path: '/inventory', hasSubmenu: true,
          submenu: [
            { id: 'inventory-all',                label: 'Ver Todo',              path: '/inventory/all' },
            { id: 'inventory-tecnologia',         label: 'Tecnología',            path: '/inventory/tecnologia' },
            { id: 'inventory-seguridad-control',  label: 'Seguridad y Control',   path: '/inventory/seguridad-control' },
            { id: 'inventory-equipos-operativos', label: 'Equipos de Línea',      path: '/inventory/equipos-operativos' },
            { id: 'inventory-mobiliario',         label: 'Mobiliario',            path: '/inventory/mobiliario' },
            { id: 'inventory-utiles-suministros', label: 'Útiles y Suministros',  path: '/inventory/utiles-suministros' },
          ],
        },
        {
          id: 'cameras', label: 'Cámaras', icon: GiCctvCamera, path: '/cameras', hasSubmenu: true,
          submenu: [
            { id: 'cameras-all',       label: 'Ver Todo',       path: '/cameras/all' },
            { id: 'cameras-revision',  label: 'Revisión',       path: '/cameras/revision',       locationType: 'revision' },
            { id: 'cameras-escuela',   label: 'Escuela',        path: '/cameras/escuela',        locationType: 'escuela_conductores' },
            { id: 'cameras-policlinico',label: 'Policlínico',   path: '/cameras/policlinico',    locationType: 'policlinico' },
            { id: 'cameras-circuito',  label: 'Circuito',       path: '/cameras/circuito',       locationType: 'circuito' },
            { id: 'cameras-disks',     label: 'Discos Extraídos',path: '/cameras/disks' },
          ],
        },
        { id: 'maintenance',    label: 'Mantenimiento',   icon: Wrench,    path: '/maintenance' },
        { id: 'flota-vehicular',label: 'Flota Vehicular', icon: Car,       path: '/flota-vehicular' },
        { id: 'requests',       label: 'Solicitudes',     icon: FileCheck, path: '/requests' },
      ],
    },
    {
      title: 'SUTRAN',
      icon: SutranIcon,
      items: [
        {
          id: 'sutran', label: 'SUTRAN', icon: SutranIcon, path: '/sutran', hasSubmenu: true,
          submenu: [
            { id: 'sutran-visits',         label: 'Visitas de Sutran',          path: '/sutran',            permissionId: 'sutran' },
            { id: 'sutran-letters',        label: 'Cartas SUTRAN',              path: '/sutran/cartas',     permissionId: 'sutran' },
            { id: 'sutran-presentations',  label: 'Presentados en inspecciones',path: '/sutran/presentados',permissionId: 'sutran' },
            { id: 'sutran-titulos',        label: 'Títulos Habilitantes',        path: '/titulos-habilitantes', permissionId: 'titulos-habilitantes' },
          ],
        },
        {
          id: 'sutran-folder', label: 'Folders SUTRAN', icon: FolderOpen, path: '#', permissionId: 'sutran', hasSubmenu: true,
          submenu: [
            { id: 'folder-ecsal', label: 'ECSAL', path: 'https://docs.google.com/spreadsheets/d/14Y03Rte9okL6lrqmgvBi2cJOVrQSGry9ALHskKlC_jo/edit?gid=1923023795#gid=1923023795', permissionId: 'sutran', external: true, locationType: 'policlinico' },
            { id: 'folder-escon', label: 'ESCON', path: 'https://docs.google.com/spreadsheets/d/1q9VILTgU3sQey9pJpHbvvbMwMytrLF1gai-LLe8ZAfs/edit?gid=847590788#gid=847590788',   permissionId: 'sutran', external: true, locationType: 'escuela_conductores' },
          ],
        },
        { id: 'mtc',                label: 'MTC Accesos',          icon: Key,  path: '/mtc' },
      ],
    },
  ];

  // ── Ítem fijo inferior: Configuración ─────────────────────────────────────
  const settingsItem: MenuItem = {
    id: 'settings',
    label: 'Configuración',
    icon: Settings,
    path: '/settings',
  };

  // ── Helpers ───────────────────────────────────────────────────────────────
  const getVisibleSubmenu = (item: MenuItem): SubmenuItem[] => {
    const items = item.submenu ?? [];
    return items.filter(sub => {
      if (!hasPermission(sub.permissionId ?? sub.id)) return false;
      // Restricción por rubro/tipo de sede: solo se muestran las opciones
      // correspondientes al tipo de sede asignada al usuario
      if (sub.locationType && allowedLocationTypes !== null) {
        return allowedLocationTypes.has(sub.locationType);
      }
      return true;
    });
  };

  const isPathActive = (path: string) => {
    if (path === '/' && location.pathname !== '/') return false;
    if (path === '#') return false;
    return location.pathname.startsWith(path);
  };

  // Flyout actual
  const allItems = [...sections.flatMap(s => s.items), settingsItem];
  const flyoutItem = flyout ? allItems.find(i => i.id === flyout.itemId) ?? null : null;
  const flyoutSubmenu = flyoutItem ? getVisibleSubmenu(flyoutItem) : [];

  // ── Handler reutilizable para ítem colapsado ─────────────────────────────
  const handleCollapsedItemClick = (
    e: React.MouseEvent<HTMLButtonElement>,
    item: MenuItem,
    submenu: SubmenuItem[],
  ) => {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    if (flyout?.itemId === item.id) {
      closeFlyout();
    } else if (item.hasSubmenu && submenu.length > 0) {
      openFlyout(item.id, rect);
    } else if (item.external) {
      window.open(item.path, '_blank', 'noopener,noreferrer');
    } else {
      navigate(item.path);
      if (window.innerWidth < 1024) onCloseMobile?.();
    }
  };

  const handleCollapsedHover = (e: React.MouseEvent, itemId: string) => {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    if (hoverLeaveTimer.current) clearTimeout(hoverLeaveTimer.current);
    openFlyout(itemId, rect);
  };

  const handleCollapsedLeave = () => {
    hoverLeaveTimer.current = setTimeout(closeFlyout, 180);
  };

  // ── Render de un ítem colapsado (icono) ──────────────────────────────────
  const CollapsedIcon = ({ item, submenu }: { item: MenuItem; submenu: SubmenuItem[] }) => {
    const Icon = item.icon;
    const isActive = isPathActive(item.path);
    const isFlyoutOpen = flyout?.itemId === item.id;
    return (
      <button
        type="button"
        data-sidebar-trigger
        title={item.label}
        aria-label={item.label}
        onClick={(e) => handleCollapsedItemClick(e, item, submenu)}
        onMouseEnter={(e) => handleCollapsedHover(e, item.id)}
        onMouseLeave={handleCollapsedLeave}
        className={`
          relative flex items-center justify-center w-11 h-11 rounded-xl transition-colors duration-150
          ${isActive || isFlyoutOpen
            ? 'bg-orange-500/15 text-amber-300'
            : 'text-stone-500 hover:text-amber-300 hover:bg-white/5'}
        `}
      >
        <Icon size={21} className="shrink-0" />
        {isActive && <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-amber-400" />}
      </button>
    );
  };

  // ── Render de un ítem expandido ───────────────────────────────────────────
  const ExpandedItem = ({ item }: { item: MenuItem }) => {
    const Icon = item.icon;
    const isActive = isPathActive(item.path);
    const submenu = getVisibleSubmenu(item);
    const isOpen = openSubmenus.has(item.id);

    if (item.external) {
      return (
        <a
          href={item.path}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => { if (window.innerWidth < 1024) onCloseMobile?.(); }}
          className="relative flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors group/link text-stone-400 hover:text-orange-50 hover:bg-white/5"
        >
          <Icon size={18} className="shrink-0 text-stone-500 group-hover/link:text-orange-300 transition-colors" />
          <span className="text-[14px] flex-1 truncate">{item.label}</span>
          <ExternalLink size={12} className="opacity-40 group-hover/link:opacity-70" />
        </a>
      );
    }

    return (
      <div>
        <button
          type="button"
          onClick={() => {
            if (item.hasSubmenu) toggleSubmenu(item.id);
            else { navigate(item.path); if (window.innerWidth < 1024) onCloseMobile?.(); }
          }}
          className={`
            relative flex w-full items-center gap-2.5 px-3 py-2 rounded-lg transition-colors group/link text-left
            ${isActive
              ? 'bg-gradient-to-r from-orange-500/20 via-orange-500/10 to-transparent text-orange-50 font-medium'
              : 'text-stone-400 hover:text-orange-50 hover:bg-white/5'}
          `}
        >
          {isActive && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 bg-amber-400 rounded-r-full" />}
          <Icon size={18} className={`shrink-0 transition-colors ${isActive ? 'text-amber-300' : 'text-stone-500 group-hover/link:text-amber-300'}`} />
          <span className="text-[14px] flex-1 truncate">{item.label}</span>
          {item.hasSubmenu && (
            <ChevronRight size={14} className={`shrink-0 opacity-40 group-hover/link:opacity-70 transition-transform duration-200 ${isOpen ? 'rotate-90' : ''}`} />
          )}
        </button>

        {item.hasSubmenu && (
          <div className={`overflow-hidden transition-[max-height,opacity] duration-200 ease-in-out ${isOpen ? 'max-h-[500px] opacity-100 mt-0.5 mb-1' : 'max-h-0 opacity-0'}`}>
            <div className="bg-white/[0.02] rounded-lg py-1 border border-white/5">
              {submenu.map(sub => (
                <div key={sub.id} className="flex items-center">
                  {sub.external ? (
                    <a
                      href={sub.path}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => { if (window.innerWidth < 1024) onCloseMobile?.(); }}
                      className="flex flex-1 items-center gap-2.5 px-3 py-1.5 text-[13px] rounded-md text-stone-400 hover:text-orange-50 hover:bg-white/5 transition-colors"
                    >
                      <div className="w-1 h-1 rounded-full bg-stone-600 shrink-0" />
                      <span className="flex-1 truncate">{sub.label}</span>
                      <ExternalLink size={11} className="opacity-40" />
                    </a>
                  ) : (
                    <NavLink
                      to={sub.path}
                      onClick={() => { if (window.innerWidth < 1024) onCloseMobile?.(); }}
                      className={({ isActive: sa }) => `
                        flex flex-1 items-center gap-2.5 px-3 py-1.5 text-[13px] rounded-md transition-colors
                        ${sa ? 'text-orange-50 bg-orange-500/15 font-medium' : 'text-stone-400 hover:text-orange-50 hover:bg-white/5'}
                      `}
                    >
                      {({ isActive: sa }) => (
                        <>
                          <div className={`w-1 h-1 rounded-full shrink-0 ${sa ? 'bg-orange-400' : 'bg-stone-600'}`} />
                          <span className="flex-1 truncate">{sub.label}</span>
                        </>
                      )}
                    </NavLink>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <>
      <style>{`
        .sidebar-scroll::-webkit-scrollbar { width: 4px; }
        .sidebar-scroll::-webkit-scrollbar-track { background: transparent; }
        .sidebar-scroll::-webkit-scrollbar-thumb { background: rgba(255,237,213,0.1); border-radius: 4px; }
        @keyframes sidebar-open {
          from { opacity: 0; transform: translateX(-8px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        .sidebar-open { animation: sidebar-open 220ms cubic-bezier(0.4,0,0.2,1) both; }
        @keyframes flyout-in {
          from { opacity: 0; transform: translateX(-6px) scale(0.97); }
          to   { opacity: 1; transform: translateX(0) scale(1); }
        }
        .flyout-in { animation: flyout-in 140ms cubic-bezier(0.4,0,0.2,1) both; }
        @keyframes system-panel-in {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .system-panel-in { animation: system-panel-in 180ms cubic-bezier(0.4,0,0.2,1) both; }
      `}</style>

      {/* Overlay móvil */}
      {mobileOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] lg:hidden" onClick={onCloseMobile} />
      )}

      {/* ── SIDEBAR ─────────────────────────────────────────────────────── */}
      <aside
        className={`
          ${collapsed ? 'w-[68px]' : 'w-72'}
          bg-black text-stone-300 h-screen transition-[width,transform] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]
          fixed left-0 top-0 z-[110] flex flex-col shadow-2xl overflow-hidden
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        {/* ── Header ── */}
        <div className="h-16 flex items-center justify-between px-3 border-b border-white/5 shrink-0">
          {!collapsed && (
            <div className="flex items-center justify-center w-full animate-in fade-in zoom-in-95 duration-200">
              <img src="/logo-en-blanco.png" alt="Logo" className="h-12 object-contain" />
            </div>
          )}
          <div className={`relative hidden lg:block ${collapsed ? 'mx-auto' : ''}`}>
            <button
              onClick={onToggleCollapse}
              className="p-1.5 rounded-md transition-colors text-stone-600 hover:text-orange-200 hover:bg-white/5"
            >
              {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
            </button>
          </div>
        </div>

        {/* ── Zona scrollable ── */}
        <div className={`flex-1 overflow-y-auto sidebar-scroll py-3 min-h-0 ${collapsed ? '' : 'sidebar-open'}`}>
          {sections.map(section => {
            const filteredItems = section.items.filter(item => {
              if (hasPermission(item.permissionId ?? item.id)) return true;
              return item.hasSubmenu && getVisibleSubmenu(item).length > 0;
            });
            if (filteredItems.length === 0) return null;

            const isClosed = closedSections.has(section.title);
            const sectionHasActive = filteredItems.some(i => !i.external && isPathActive(i.path));

            return (
              <div key={section.title} className={`${collapsed ? 'px-2 mb-1' : 'px-2 mb-0.5'}`}>
                {/* Cabecera de sección (solo expandido) */}
                {!collapsed && (
                  <button
                    type="button"
                    onClick={() => toggleSection(section.title)}
                    aria-expanded={!isClosed}
                    className="group/section flex w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-orange-500/40"
                  >
                    <span className={`h-px flex-1 transition-colors ${isClosed ? 'bg-stone-800' : 'bg-stone-700/80 group-hover/section:bg-orange-200/15'}`} />
                    <span className={`whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors ${isClosed && sectionHasActive ? 'text-orange-200' : 'text-stone-500 group-hover/section:text-orange-200'}`}>
                      {section.title}
                    </span>
                    {isClosed && sectionHasActive && <span className="h-1 w-1 shrink-0 rounded-full bg-orange-400" />}
                    <ChevronDown size={10} className={`shrink-0 text-stone-600 transition-transform duration-150 group-hover/section:text-orange-300 ${isClosed ? '-rotate-90' : ''}`} />
                    <span className={`h-px flex-1 transition-colors ${isClosed ? 'bg-stone-800' : 'bg-stone-700/80 group-hover/section:bg-orange-200/15'}`} />
                  </button>
                )}

                {(!isClosed || collapsed) && (
                  <div className={`space-y-0.5 ${collapsed ? 'flex flex-col items-center' : ''}`}>
                    {filteredItems.map(item => {
                      const submenu = getVisibleSubmenu(item);
                      return collapsed
                        ? <CollapsedIcon key={item.id} item={item} submenu={submenu} />
                        : <ExpandedItem key={item.id} item={item} />;
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* ── ZONA FIJA INFERIOR — CONFIGURACIÓN ── */}
        {hasPermission('settings') && (
          <div className="shrink-0 border-t border-white/5 bg-black p-2">
            {collapsed ? (
              <div className="flex justify-center">
                <CollapsedIcon item={settingsItem} submenu={[]} />
              </div>
            ) : (
              <ExpandedItem item={settingsItem} />
            )}
          </div>
        )}
      </aside>

      {/* ── FLYOUT (portal fijo, fuera del aside) ── */}
      {collapsed && flyout && (
        <div
          ref={flyoutRef}
          data-sidebar-flyout
          onMouseEnter={() => { if (hoverLeaveTimer.current) clearTimeout(hoverLeaveTimer.current); }}
          onMouseLeave={handleCollapsedLeave}
          className="fixed z-[200] flyout-in"
          style={{ left: 76, top: flyoutAdjustedTop }}
        >
          {flyoutItem && flyoutItem.hasSubmenu && flyoutSubmenu.length > 0 ? (
            /* ── Panel con submenú ── */
            <div className="w-56 bg-zinc-950 border border-white/10 rounded-xl shadow-2xl overflow-hidden">
              <div className="flex items-center gap-2.5 px-4 py-3 border-b border-white/5">
                {(() => { const Icon = flyoutItem.icon; return <Icon size={14} className="text-orange-400 shrink-0" />; })()}
                <span className="text-[11px] font-semibold text-orange-200/80 uppercase tracking-[0.14em] truncate">
                  {flyoutItem.label}
                </span>
              </div>
              <div className="py-1.5 px-1.5 space-y-0.5">
                {flyoutSubmenu.map(sub => (
                  <div key={sub.id} className="flex items-center">
                    {sub.external ? (
                      <a
                        href={sub.path}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={closeFlyout}
                        className="flex flex-1 items-center gap-2.5 px-3 py-2 text-[13px] rounded-lg text-stone-400 hover:text-orange-50 hover:bg-white/5 transition-colors"
                      >
                        <div className="w-1 h-1 rounded-full bg-stone-600 shrink-0" />
                        <span className="flex-1 truncate">{sub.label}</span>
                        <ExternalLink size={11} className="opacity-40 shrink-0" />
                      </a>
                    ) : (
                      <NavLink
                        to={sub.path}
                        onClick={() => { closeFlyout(); if (window.innerWidth < 1024) onCloseMobile?.(); }}
                        className={({ isActive: sa }) => `
                          flex flex-1 items-center gap-2.5 px-3 py-2 text-[13px] rounded-lg transition-colors
                          ${sa ? 'bg-orange-500/15 text-orange-100 font-medium' : 'text-stone-400 hover:text-orange-50 hover:bg-white/5'}
                        `}
                      >
                        {({ isActive: sa }) => (
                          <>
                            <div className={`w-1 h-1 rounded-full shrink-0 ${sa ? 'bg-orange-400' : 'bg-stone-600'}`} />
                            <span className="flex-1 truncate">{sub.label}</span>
                          </>
                        )}
                      </NavLink>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : flyoutItem ? (
            /* ── Tooltip simple ── */
            <button
              type="button"
              onClick={() => {
                if (flyoutItem.external) window.open(flyoutItem.path, '_blank', 'noopener,noreferrer');
                else { navigate(flyoutItem.path); if (window.innerWidth < 1024) onCloseMobile?.(); }
                closeFlyout();
              }}
              className={`
                flex items-center gap-2.5 px-4 py-2.5 rounded-xl cursor-pointer text-[13px] font-medium
                shadow-2xl border border-white/10 whitespace-nowrap transition-colors
                ${isPathActive(flyoutItem.path)
                  ? 'bg-orange-500/20 text-orange-100 border-orange-500/20'
                  : 'bg-zinc-950 text-stone-200 hover:bg-zinc-900 hover:text-orange-50'}
              `}
            >
              {(() => { const Icon = flyoutItem.icon; return <Icon size={15} className="text-orange-400 shrink-0" />; })()}
              <span>{flyoutItem.label}</span>
            </button>
          ) : null}
        </div>
      )}
    </>
  );
}
