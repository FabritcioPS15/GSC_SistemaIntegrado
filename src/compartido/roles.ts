/**
 * Configuración central de roles y permisos por defecto.
 *
 * - ROLE_PERMISSIONS: permisos por defecto (fábrica) de cada rol predefinido.
 *   Se usan cuando el rol no tiene una configuración guardada en la tabla
 *   `role_permissions` (editor de "Roles y permisos").
 * - La tabla `role_permissions` permite personalizar, por rol, lo que cada
 *   rol puede ver/editar. Esa configuración tiene prioridad sobre estos
 *   valores por defecto.
 * - Los permisos personalizados de un usuario (columna `users.permissions`)
 *   tienen prioridad sobre los permisos del rol.
 *
 * ⚠️ REGLA: Todo módulo nuevo debe registrarse aquí (si aplica a roles) y en
 *            el árbol de permisos compartido (`compartido/permisos.ts`).
 */

export const ROLE_PERMISSIONS: Record<string, string[]> = {
  // Super Admin: Acceso absoluto a todo
  super_admin: [
    'dashboard-view', 'dashboard-edit',

    'tickets-view', 'tickets-create', 'tickets-edit', 'tickets-delete',
    'tickets-dashboard-view', 'tickets-mine-view', 'tickets-reports-view', 'tickets-history-view',

    'checklist-view', 'checklist-edit', 'checklist-create',
    'checklist-escon-view', 'checklist-ecsal-view', 'checklist-citv-view',
    'checklist-interactive-view',

    'inventory-view', 'inventory-create', 'inventory-edit', 'inventory-delete',
    'spare-parts-view', 'inventory-pc-view', 'inventory-celular-view', 'inventory-dvr-view', 'inventory-impresora-view',
    'inventory-escaner-view', 'inventory-monitor-view', 'inventory-laptop-view', 'inventory-proyector-view', 'inventory-switch-view',
    'inventory-chip-view', 'inventory-tinte-view', 'inventory-fuente-view', 'inventory-ram-view', 'inventory-disco-view',
    'inventory-disco-extraido-view', 'inventory-maquinaria-view',

    'cameras-view', 'cameras-edit',
    'cameras-revision-view', 'cameras-escuela-view', 'cameras-policlinico-view', 'cameras-circuito-view',

    'maintenance-view', 'maintenance-create', 'maintenance-edit',
    'maintenance-pending-view', 'maintenance-in-progress-view', 'maintenance-completed-view',

    'flota-vehicular-view', 'flota-vehicular-edit',

    'infraestructura-ti-view', 'infraestructura-ti-edit',
    'herramientas-equipos-view', 'herramientas-equipos-edit',
    'instalaciones-view', 'instalaciones-edit',

    'requests-view', 'requests-create', 'requests-edit', 'requests-delete',
    'quotations-view', 'quotations-edit',

    'users-view', 'users-create', 'users-edit', 'users-delete',
    'locations-view', 'locations-create', 'locations-edit', 'locations-delete',
    'companies-view', 'companies-create', 'companies-edit', 'companies-delete',
    'sutran-view', 'sutran-edit',
    'mtc-view', 'mtc-edit',
    'servers-view', 'servers-edit',
    'painpoint-view', 'painpoint-create', 'painpoint-edit',
    'titulos-habilitantes-view', 'titulos-habilitantes-edit',
    'planos-defensa-civil-view', 'planos-defensa-civil-edit',
    'sent-view', 'sent-create', 'sent-edit',
    'sent-lima-view', 'sent-provincias-view',

    'reports-view', 'vacations-view', 'settings-view',
    'audit-view', 'audit-export', 'cvs-view',
  ],

  // Gerencia: Acceso completo a todo excepto configuración crítica del sistema
  gerencia: [
    'dashboard-view', 'dashboard-edit',

    'tickets-view', 'tickets-create', 'tickets-edit', 'tickets-delete',
    'tickets-dashboard-view', 'tickets-mine-view', 'tickets-reports-view', 'tickets-history-view',

    'checklist-view', 'checklist-edit', 'checklist-create',
    'checklist-escon-view', 'checklist-ecsal-view', 'checklist-citv-view',
    'checklist-interactive-view',

    'inventory-view', 'inventory-create', 'inventory-edit', 'inventory-delete',
    'spare-parts-view', 'inventory-pc-view', 'inventory-celular-view', 'inventory-dvr-view', 'inventory-impresora-view',
    'inventory-escaner-view', 'inventory-monitor-view', 'inventory-laptop-view', 'inventory-proyector-view', 'inventory-switch-view',
    'inventory-chip-view', 'inventory-tinte-view', 'inventory-fuente-view', 'inventory-ram-view', 'inventory-disco-view',
    'inventory-disco-extraido-view', 'inventory-maquinaria-view',

    'cameras-view', 'cameras-edit',
    'cameras-revision-view', 'cameras-escuela-view', 'cameras-policlinico-view', 'cameras-circuito-view',

    'maintenance-view', 'maintenance-create', 'maintenance-edit',
    'maintenance-pending-view', 'maintenance-in-progress-view', 'maintenance-completed-view',

    'flota-vehicular-view', 'flota-vehicular-edit',

    'infraestructura-ti-view', 'infraestructura-ti-edit',
    'herramientas-equipos-view', 'herramientas-equipos-edit',
    'instalaciones-view', 'instalaciones-edit',

    'requests-view', 'requests-create', 'requests-edit', 'requests-delete',
    'quotations-view', 'quotations-edit',

    'users-view', 'users-create', 'users-edit', 'users-delete',
    'locations-view', 'locations-create', 'locations-edit', 'locations-delete',
    'companies-view', 'companies-create', 'companies-edit', 'companies-delete',
    'sutran-view', 'sutran-edit',
    'mtc-view', 'mtc-edit',
    'painpoint-view', 'painpoint-create', 'painpoint-edit',
    'sent-view', 'sent-create', 'sent-edit',
    'sent-lima-view', 'sent-provincias-view',

    'reports-view', 'vacations-view', 'vacations-edit',
    'audit-view', 'audit-export', 'cvs-view',
    'titulos-habilitantes-view', 'titulos-habilitantes-edit',
    'planos-defensa-civil-view', 'planos-defensa-civil-edit',
    'spare-parts-view',
  ],

  // Sistemas: Acceso completo a todo lo técnico y configuración
  sistemas: [
    'dashboard-view', 'dashboard-edit',

    'tickets-view', 'tickets-create', 'tickets-edit', 'tickets-delete',
    'tickets-dashboard-view', 'tickets-mine-view', 'tickets-reports-view', 'tickets-history-view',

    'checklist-view', 'checklist-edit', 'checklist-create',
    'checklist-escon-view', 'checklist-ecsal-view', 'checklist-citv-view',
    'checklist-interactive-view',

    'inventory-view', 'inventory-create', 'inventory-edit', 'inventory-delete',
    'spare-parts-view', 'inventory-pc-view', 'inventory-celular-view', 'inventory-dvr-view', 'inventory-impresora-view',
    'inventory-escaner-view', 'inventory-monitor-view', 'inventory-laptop-view', 'inventory-proyector-view', 'inventory-switch-view',
    'inventory-chip-view', 'inventory-tinte-view', 'inventory-fuente-view', 'inventory-ram-view', 'inventory-disco-view',
    'inventory-disco-extraido-view', 'inventory-maquinaria-view',

    'cameras-view', 'cameras-edit',
    'cameras-revision-view', 'cameras-escuela-view', 'cameras-policlinico-view', 'cameras-circuito-view',

    'maintenance-view', 'maintenance-create', 'maintenance-edit',
    'maintenance-pending-view', 'maintenance-in-progress-view', 'maintenance-completed-view',

    'flota-vehicular-view', 'flota-vehicular-edit',

    'infraestructura-ti-view', 'infraestructura-ti-edit',
    'herramientas-equipos-view', 'herramientas-equipos-edit',
    'instalaciones-view', 'instalaciones-edit',

    'requests-view', 'requests-create', 'requests-edit', 'requests-delete',
    'quotations-view', 'quotations-edit',

    'users-view', 'users-create', 'users-edit', 'users-delete',
    'locations-view', 'locations-create', 'locations-edit', 'locations-delete',
    'companies-view', 'companies-create', 'companies-edit', 'companies-delete',
    'sutran-view', 'sutran-edit',
    'mtc-view', 'mtc-edit',
    'servers-view', 'servers-edit',
    'painpoint-view', 'painpoint-create', 'painpoint-edit',
    'sent-view', 'sent-create', 'sent-edit',
    'sent-lima-view', 'sent-provincias-view',

    'reports-view', 'vacations-view', 'vacations-edit', 'settings-view',
    'audit-view', 'audit-export', 'cvs-view',
    'titulos-habilitantes-view', 'titulos-habilitantes-edit',
    'planos-defensa-civil-view', 'planos-defensa-civil-edit',
    'spare-parts-view',
  ],

  // Supervisores: lo esencial en modo consulta (sin Usuarios, Sedes, Servidores, Enviados)
  supervisores: [
    'dashboard-view', 'dashboard-edit',
    'tickets-view', 'tickets-create', 'tickets-edit', 'tickets-delete',
    'tickets-dashboard-view', 'tickets-mine-view', 'tickets-reports-view', 'tickets-history-view',
    'checklist-view', 'checklist-edit', 'checklist-create',
    'checklist-escon-view', 'checklist-ecsal-view', 'checklist-citv-view',
    'checklist-interactive-view',
    'cameras-view', 'cameras-edit',
    'cameras-revision-view', 'cameras-escuela-view', 'cameras-policlinico-view', 'cameras-circuito-view',
    'flota-vehicular-view', 'flota-vehicular-edit',
    'inventory-view', 'maintenance-view', 'requests-view',
    'sutran-view', 'sutran-edit',
    'mtc-view', 'mtc-edit',
    'audit-view', 'audit-export', 'cvs-view',
  ],

  // Administradores: Acceso amplio administrativo; títulos/planos solo en su sede
  administradores: [
    'dashboard-view',
    'tickets-view', 'tickets-create', 'tickets-edit',
    'tickets-dashboard-view', 'tickets-mine-view',
    'checklist-view', 'checklist-edit',
    'checklist-escon-view', 'checklist-ecsal-view', 'checklist-citv-view',
    'inventory-view', 'inventory-create', 'inventory-edit',
    'spare-parts-view', 'inventory-pc-view', 'inventory-celular-view', 'inventory-dvr-view', 'inventory-impresora-view',
    'inventory-escaner-view', 'inventory-monitor-view', 'inventory-laptop-view', 'inventory-proyector-view', 'inventory-switch-view',
    'inventory-chip-view', 'inventory-tinte-view', 'inventory-fuente-view', 'inventory-ram-view', 'inventory-disco-view',
    'inventory-disco-extraido-view', 'inventory-maquinaria-view',
    'cameras-view',
    'cameras-revision-view', 'cameras-escuela-view', 'cameras-policlinico-view',
    'maintenance-view', 'maintenance-create', 'maintenance-edit',
    'maintenance-pending-view', 'maintenance-in-progress-view', 'maintenance-completed-view',
    'titulos-habilitantes-view', 'titulos-habilitantes-edit',
    'planos-defensa-civil-view', 'planos-defensa-civil-edit',
    'requests-view', 'requests-create', 'requests-edit',
    'flota-vehicular-view', 'flota-vehicular-edit',
    'quotations-view', 'quotations-edit',
    'spare-parts-view', 'spare-parts-edit',
    'reports-view',
    'cvs-view', 'cvs-edit',
    'vacations-view', 'vacations-edit',
    'painpoint-view', 'painpoint-create', 'painpoint-edit',
  ],

  // Área Legal: Acceso a legal, flota, sutran, mtc, etc.
  area_legal: [
    'dashboard-view',
    'tickets-view', 'tickets-create', 'tickets-edit',
    'tickets-dashboard-view', 'tickets-mine-view',
    'locations-view',
    'sutran-view', 'sutran-edit',
    'mtc-view', 'mtc-edit',
    'flota-vehicular-view', 'flota-vehicular-edit',
    'inventory-view', 'cameras-view', 'maintenance-view', 'requests-view',
    'audit-view',
  ],

  // Área Contable: Cámaras, tickets, flota, sedes
  area_contable: [
    'dashboard-view',
    'tickets-view', 'tickets-create', 'tickets-edit',
    'tickets-dashboard-view', 'tickets-mine-view',
    'cameras-view',
    'cameras-revision-view', 'cameras-escuela-view', 'cameras-policlinico-view', 'cameras-circuito-view',
    'flota-vehicular-view',
    'locations-view',
    'inventory-view', 'maintenance-view', 'requests-view', 'reports-view',
  ],

  // Personalizado: sin accesos por defecto; se configura en "Roles y permisos"
  // o, por usuario, con permisos individuales.
  personalizado: [],
};

/** Orden en el que se muestran los roles en la configuración. */
export const ROLE_ORDER = [
  'super_admin',
  'gerencia',
  'sistemas',
  'supervisores',
  'administradores',
  'area_legal',
  'area_contable',
  'personalizado',
];

export const ROLE_LABELS: Record<string, string> = {
  super_admin: 'Super Admin',
  gerencia: 'Gerencia',
  sistemas: 'Sistemas',
  supervisores: 'Supervisores',
  administradores: 'Administradores',
  area_legal: 'Área Legal',
  area_contable: 'Área Contable',
  personalizado: 'Personalizado',
};

export const ROLE_DESCRIPTIONS: Record<string, string> = {
  super_admin: 'Control total del sistema. Sus permisos no se pueden restringir.',
  gerencia: 'Supervisión estratégica y visibilidad de todas las operaciones.',
  sistemas: 'Soporte técnico, servidores, infraestructura y configuración técnica.',
  supervisores: 'Gestión operativa diaria de tickets, cámaras, checklist y flota.',
  administradores: 'Gestión administrativa y operativa básica.',
  area_legal: 'Cumplimiento normativo, SUTRAN, MTC y flota vehicular.',
  area_contable: 'Consulta de cámaras, tickets, flota y sedes.',
  personalizado: 'Rol base configurable. Cada usuario puede tener además permisos propios.',
};

export function getRoleLabel(role: string): string {
  return ROLE_LABELS[role] ?? role;
}

/**
 * Definición de un rol. Los roles predefinidos viven en código y los
 * personalizados se guardan en la tabla `public.roles`.
 */
export type RoleDefinition = {
  id: string;
  label: string;
  description: string;
  color: string;
  icon: string;
  isSystem: boolean;
  sortOrder: number;
};

const DEFAULT_ROLE_STYLE: Record<string, { color: string; icon: string }> = {
  super_admin: { color: '#7c3aed', icon: 'crown' },
  gerencia: { color: '#4f46e5', icon: 'trending-up' },
  sistemas: { color: '#0d9488', icon: 'lock' },
  supervisores: { color: '#2563eb', icon: 'shield' },
  administradores: { color: '#059669', icon: 'users' },
  area_legal: { color: '#9333ea', icon: 'scale' },
  area_contable: { color: '#d97706', icon: 'calculator' },
  personalizado: { color: '#475569', icon: 'settings' },
};

/** Convierte una clave de color antigua a HEX (compatibilidad). */
const LEGACY_COLOR_HEX: Record<string, string> = {
  slate: '#475569', blue: '#2563eb', indigo: '#4f46e5', violet: '#7c3aed',
  purple: '#9333ea', teal: '#0d9488', emerald: '#059669', green: '#16a34a',
  amber: '#d97706', orange: '#ea580c', rose: '#e11d48', fuchsia: '#c026d3',
};

export function getRoleColorHex(color?: string): string {
  if (!color) return '#475569';
  return color.startsWith('#') ? color : (LEGACY_COLOR_HEX[color] ?? '#475569');
}

/** Roles de fábrica, usados mientras la tabla `roles` no esté disponible. */
export const DEFAULT_ROLES: RoleDefinition[] = ROLE_ORDER.map((id, index) => ({
  id,
  label: ROLE_LABELS[id] ?? id,
  description: ROLE_DESCRIPTIONS[id] ?? '',
  color: DEFAULT_ROLE_STYLE[id]?.color ?? 'slate',
  icon: DEFAULT_ROLE_STYLE[id]?.icon ?? 'user',
  isSystem: true,
  sortOrder: (index + 1) * 10,
}));

export interface CustomRole {
  role: string;
  label: string;
  description?: string;
  color?: string;
  icon?: string;
  is_custom?: boolean;
  permissions?: string[];
  created_at?: string;
}

export const PRESET_ROLE_COLORS = [
  { label: 'Violeta Real', hex: '#7c3aed', bg: 'bg-violet-100', text: 'text-violet-700', badge: 'bg-violet-50 text-violet-700 border-violet-200' },
  { label: 'Índigo Ejecutivo', hex: '#4f46e5', bg: 'bg-indigo-100', text: 'text-indigo-700', badge: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { label: 'Azul Corporativo', hex: '#2563eb', bg: 'bg-blue-100', text: 'text-blue-700', badge: 'bg-blue-50 text-blue-700 border-blue-200' },
  { label: 'Teal Técnico', hex: '#0d9488', bg: 'bg-teal-100', text: 'text-teal-700', badge: 'bg-teal-50 text-teal-700 border-teal-200' },
  { label: 'Esmeralda Admin', hex: '#059669', bg: 'bg-emerald-100', text: 'text-emerald-700', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { label: 'Ámbar Contable', hex: '#d97706', bg: 'bg-amber-100', text: 'text-amber-700', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
  { label: 'Púrpura Legal', hex: '#9333ea', bg: 'bg-purple-100', text: 'text-purple-700', badge: 'bg-purple-50 text-purple-700 border-purple-200' },
  { label: 'Rosa Moderno', hex: '#e11d48', bg: 'bg-rose-100', text: 'text-rose-700', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
  { label: 'Cian Fresco', hex: '#0891b2', bg: 'bg-cyan-100', text: 'text-cyan-700', badge: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  { label: 'Pizarra Neutro', hex: '#475569', bg: 'bg-slate-100', text: 'text-slate-700', badge: 'bg-slate-100 text-slate-700 border-slate-200' },
];

export const DEFAULT_ROLE_HEX_COLORS: Record<string, string> = {
  super_admin: '#7c3aed',
  gerencia: '#4f46e5',
  sistemas: '#0d9488',
  supervisores: '#2563eb',
  administradores: '#059669',
  area_legal: '#9333ea',
  area_contable: '#d97706',
  personalizado: '#475569',
};

export function getRoleBadgeStyle(role: string, customColor?: string) {
  const hex = customColor || DEFAULT_ROLE_HEX_COLORS[role] || '#475569';
  const preset = PRESET_ROLE_COLORS.find(p => p.hex.toLowerCase() === hex.toLowerCase());
  if (preset) {
    return {
      className: preset.badge,
      style: {},
    };
  }
  return {
    className: 'border',
    style: {
      backgroundColor: `${hex}15`,
      color: hex,
      borderColor: `${hex}40`,
    },
  };
}

export function getConsolidatedRoles(dbRoles: CustomRole[] = []): CustomRole[] {
  const map = new Map<string, CustomRole>();

  // 1. Sembrar roles estándar
  ROLE_ORDER.forEach(r => {
    map.set(r, {
      role: r,
      label: ROLE_LABELS[r] || r,
      description: ROLE_DESCRIPTIONS[r] || '',
      color: DEFAULT_ROLE_HEX_COLORS[r] || '#475569',
      is_custom: false,
    });
  });

  // 2. Sobrescribir o añadir desde BD
  dbRoles.forEach(r => {
    const existing = map.get(r.role);
    map.set(r.role, {
      role: r.role,
      label: r.label || existing?.label || r.role,
      description: r.description || existing?.description || '',
      color: r.color || existing?.color || DEFAULT_ROLE_HEX_COLORS[r.role] || '#475569',
      is_custom: r.is_custom ?? (existing ? false : true),
      permissions: r.permissions,
    });
  });

  return Array.from(map.values());
}
