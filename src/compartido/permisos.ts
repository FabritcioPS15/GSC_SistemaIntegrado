/**
 * Catálogo central de permisos del sistema.
 *
 * Se usa tanto en el formulario de usuarios (permisos personalizados) como en
 * el editor de permisos por rol. Mantener aquí el árbol evita que ambos
 * formularios se desincronicen.
 *
 * Cada módulo define permisos de acción (`-view`, `-edit`, ...) y, si tiene
 * submenú, opciones internas que se controlan con `-view` / `-edit`.
 */

export type PermissionAction = 'view' | 'edit';

export type PermissionCategory = 'Principal' | 'Operativo' | 'Administrativo' | 'Sistema';

export type PermissionOption = {
  id: string;
  label: string;
  type: PermissionAction;
};

export type PermissionSubmenu = {
  id: string;
  label: string;
};

export type PermissionModule = {
  id: string;
  label: string;
  category: PermissionCategory;
  hasSubmenu: boolean;
  submenu?: PermissionSubmenu[];
  permissions: PermissionOption[];
};

export const PERMISSION_CATEGORIES: PermissionCategory[] = [
  'Principal',
  'Operativo',
  'Administrativo',
  'Sistema',
];

export const PERMISSION_TREE: PermissionModule[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    category: 'Principal',
    hasSubmenu: false,
    permissions: [
      { id: 'dashboard-view', label: 'Ver Dashboard', type: 'view' },
      { id: 'dashboard-edit', label: 'Editar Dashboard', type: 'edit' },
    ],
  },
  {
    id: 'tickets',
    label: 'Mesa de Ayuda',
    category: 'Principal',
    hasSubmenu: true,
    submenu: [
      { id: 'tickets-dashboard', label: 'Dashboard General' },
      { id: 'tickets-mine', label: 'Mis Tickets' },
      { id: 'tickets-reports', label: 'Reportes' },
      { id: 'tickets-history', label: 'Historial de Tickets' },
    ],
    permissions: [
      { id: 'tickets-view', label: 'Ver Tickets', type: 'view' },
      { id: 'tickets-create', label: 'Crear Tickets', type: 'edit' },
      { id: 'tickets-edit', label: 'Editar Tickets', type: 'edit' },
      { id: 'tickets-delete', label: 'Eliminar Tickets', type: 'edit' },
    ],
  },
  {
    id: 'checklist',
    label: 'Checklist',
    category: 'Principal',
    hasSubmenu: true,
    submenu: [
      { id: 'checklist-all', label: 'Ver Todo' },
      { id: 'checklist-escon', label: 'ESCON' },
      { id: 'checklist-ecsal', label: 'ECSAL' },
      { id: 'checklist-citv', label: 'CITV' },
      { id: 'checklist-comentarios', label: 'Comentarios' },
    ],
    permissions: [
      { id: 'checklist-view', label: 'Ver Checklist', type: 'view' },
      { id: 'checklist-edit', label: 'Editar Checklist', type: 'edit' },
      { id: 'checklist-create', label: 'Crear Checklist', type: 'edit' },
    ],
  },
  {
    id: 'inventory',
    label: 'Inventario',
    category: 'Operativo',
    hasSubmenu: true,
    submenu: [
      { id: 'inventory-all', label: 'Ver Todo' },
      { id: 'inventory-stock', label: 'Stock y Almacenes' },
      { id: 'inventory-auditorias', label: 'Auditoría Física (QR)' },
      { id: 'inventory-tecnologia', label: 'Tecnología' },
      { id: 'inventory-seguridad-control', label: 'Seguridad y Control' },
      { id: 'inventory-equipos-operativos', label: 'Equipos de Línea' },
      { id: 'inventory-mobiliario', label: 'Mobiliario' },
      { id: 'inventory-utiles-suministros', label: 'Útiles y Suministros' },
      { id: 'inventory-flota-vehicular', label: 'Flota Vehicular' },
      { id: 'inventory-infraestructura-ti', label: 'Infraestructura TI' },
      { id: 'inventory-herramientas-equipos', label: 'Herramientas y Equipos' },
      { id: 'inventory-instalaciones', label: 'Instalaciones' },
      { id: 'inventory-disco-extraido', label: 'Disco Extraído' },
    ],
    permissions: [
      { id: 'inventory-view', label: 'Ver Inventario', type: 'view' },
      { id: 'inventory-create', label: 'Crear Items', type: 'edit' },
      { id: 'inventory-edit', label: 'Editar Items', type: 'edit' },
      { id: 'inventory-delete', label: 'Eliminar Items', type: 'edit' },
    ],
  },
  {
    id: 'cameras',
    label: 'Cámaras',
    category: 'Operativo',
    hasSubmenu: true,
    submenu: [
      { id: 'cameras-all', label: 'Ver Todo' },
      { id: 'cameras-revision', label: 'Revisión' },
      { id: 'cameras-escuela', label: 'Escuela' },
      { id: 'cameras-policlinico', label: 'Policlínico' },
      { id: 'cameras-circuito', label: 'Circuito' },
      { id: 'cameras-disks', label: 'Discos Extraídos' },
    ],
    permissions: [
      { id: 'cameras-view', label: 'Ver Cámaras', type: 'view' },
      { id: 'cameras-edit', label: 'Configurar Cámaras', type: 'edit' },
    ],
  },
  {
    id: 'maintenance',
    label: 'Mantenimiento',
    category: 'Operativo',
    hasSubmenu: true,
    submenu: [
      { id: 'maintenance-pending', label: 'Pendientes' },
      { id: 'maintenance-in-progress', label: 'En Progreso' },
      { id: 'maintenance-completed', label: 'Completados' },
    ],
    permissions: [
      { id: 'maintenance-view', label: 'Ver Mantenimiento', type: 'view' },
      { id: 'maintenance-create', label: 'Crear Mantenimiento', type: 'edit' },
      { id: 'maintenance-edit', label: 'Editar Mantenimiento', type: 'edit' },
    ],
  },
  {
    id: 'flota-vehicular',
    label: 'Flota Vehicular',
    category: 'Operativo',
    hasSubmenu: false,
    permissions: [
      { id: 'flota-vehicular-view', label: 'Ver Flota', type: 'view' },
      { id: 'flota-vehicular-edit', label: 'Editar Flota', type: 'edit' },
    ],
  },
  {
    id: 'requests',
    label: 'Solicitudes',
    category: 'Operativo',
    hasSubmenu: false,
    permissions: [
      { id: 'requests-view', label: 'Ver Solicitudes', type: 'view' },
      { id: 'requests-edit', label: 'Gestionar Solicitudes', type: 'edit' },
    ],
  },
  {
    id: 'quotations',
    label: 'Cotizaciones',
    category: 'Operativo',
    hasSubmenu: false,
    permissions: [
      { id: 'quotations-view', label: 'Ver Cotizaciones', type: 'view' },
      { id: 'quotations-edit', label: 'Gestionar Cotizaciones', type: 'edit' },
    ],
  },
  {
    id: 'spare-parts',
    label: 'Repuestos',
    category: 'Operativo',
    hasSubmenu: false,
    permissions: [
      { id: 'spare-parts-view', label: 'Ver Repuestos', type: 'view' },
      { id: 'spare-parts-edit', label: 'Editar Repuestos', type: 'edit' },
    ],
  },
  {
    id: 'cvs',
    label: "CV's",
    category: 'Administrativo',
    hasSubmenu: false,
    permissions: [
      { id: 'cvs-view', label: "Ver CV's", type: 'view' },
      { id: 'cvs-edit', label: "Editar CV's", type: 'edit' },
    ],
  },
  {
    id: 'titulos-habilitantes',
    label: 'Títulos Habilitantes',
    category: 'Administrativo',
    hasSubmenu: false,
    permissions: [
      { id: 'titulos-habilitantes-view', label: 'Ver Títulos', type: 'view' },
      { id: 'titulos-habilitantes-edit', label: 'Editar Títulos', type: 'edit' },
    ],
  },
  {
    id: 'planos-defensa-civil',
    label: 'Planos Defensa Civil',
    category: 'Administrativo',
    hasSubmenu: false,
    permissions: [
      { id: 'planos-defensa-civil-view', label: 'Ver Planos', type: 'view' },
      { id: 'planos-defensa-civil-edit', label: 'Editar Planos', type: 'edit' },
    ],
  },
  {
    id: 'vacations',
    label: 'Vacaciones',
    category: 'Administrativo',
    hasSubmenu: false,
    permissions: [
      { id: 'vacations-view', label: 'Ver Vacaciones', type: 'view' },
      { id: 'vacations-edit', label: 'Editar Vacaciones', type: 'edit' },
    ],
  },
  {
    id: 'reports',
    label: 'Reportes',
    category: 'Sistema',
    hasSubmenu: false,
    permissions: [
      { id: 'reports-view', label: 'Ver Reportes', type: 'view' },
      { id: 'reports-edit', label: 'Editar Reportes', type: 'edit' },
    ],
  },
  {
    id: 'users',
    label: 'Usuarios',
    category: 'Administrativo',
    hasSubmenu: false,
    permissions: [
      { id: 'users-view', label: 'Ver Usuarios', type: 'view' },
      { id: 'users-create', label: 'Crear Usuarios', type: 'edit' },
      { id: 'users-edit', label: 'Editar Usuarios', type: 'edit' },
      { id: 'users-delete', label: 'Eliminar Usuarios', type: 'edit' },
    ],
  },
  {
    id: 'locations',
    label: 'Sedes',
    category: 'Administrativo',
    hasSubmenu: false,
    permissions: [
      { id: 'locations-view', label: 'Ver Sedes', type: 'view' },
      { id: 'locations-create', label: 'Crear Sedes', type: 'edit' },
      { id: 'locations-edit', label: 'Editar Sedes', type: 'edit' },
      { id: 'locations-delete', label: 'Eliminar Sedes', type: 'edit' },
    ],
  },
  {
    id: 'companies',
    label: 'Unidades de Negocio',
    category: 'Administrativo',
    hasSubmenu: false,
    permissions: [
      { id: 'companies-view', label: 'Ver Unidades de Negocio', type: 'view' },
      { id: 'companies-create', label: 'Crear Unidades de Negocio', type: 'edit' },
      { id: 'companies-edit', label: 'Editar Unidades de Negocio', type: 'edit' },
      { id: 'companies-delete', label: 'Eliminar Unidades de Negocio', type: 'edit' },
    ],
  },
  {
    id: 'sutran',
    label: 'Sutran',
    category: 'Administrativo',
    hasSubmenu: true,
    submenu: [
      { id: 'sutran-visits', label: 'Visitas de Sutran' },
      { id: 'sutran-letters', label: 'Cartas SUTRAN' },
      { id: 'sutran-presentations', label: 'Presentados en inspecciones' },
      { id: 'sutran-folders', label: 'Folders SUTRAN (accesos)' },
    ],
    permissions: [
      { id: 'sutran-view', label: 'Ver Sutran', type: 'view' },
      { id: 'sutran-edit', label: 'Editar Sutran', type: 'edit' },
    ],
  },
  {
    id: 'mtc',
    label: 'MTC Accesos',
    category: 'Administrativo',
    hasSubmenu: false,
    permissions: [
      { id: 'mtc-view', label: 'Ver MTC', type: 'view' },
      { id: 'mtc-edit', label: 'Editar MTC', type: 'edit' },
    ],
  },
  {
    id: 'servers',
    label: 'Servidores',
    category: 'Administrativo',
    hasSubmenu: false,
    permissions: [
      { id: 'servers-view', label: 'Ver Servidores', type: 'view' },
      { id: 'servers-edit', label: 'Configurar Servidores', type: 'edit' },
    ],
  },
  {
    id: 'painpoint',
    label: 'Painpoints',
    category: 'Administrativo',
    hasSubmenu: false,
    permissions: [
      { id: 'painpoint-view', label: 'Ver Painpoints', type: 'view' },
      { id: 'painpoint-create', label: 'Crear Painpoints', type: 'edit' },
      { id: 'painpoint-edit', label: 'Editar Painpoints', type: 'edit' },
    ],
  },
  {
    id: 'sent',
    label: 'Enviados',
    category: 'Administrativo',
    hasSubmenu: true,
    submenu: [
      { id: 'sent-lima', label: 'Lima' },
      { id: 'sent-provincias', label: 'Provincias' },
    ],
    permissions: [
      { id: 'sent-view', label: 'Ver Enviados', type: 'view' },
      { id: 'sent-create', label: 'Crear Envíos', type: 'edit' },
      { id: 'sent-edit', label: 'Editar Envíos', type: 'edit' },
    ],
  },
  {
    id: 'settings',
    label: 'Configuración',
    category: 'Sistema',
    hasSubmenu: false,
    permissions: [
      { id: 'settings-view', label: 'Ver Configuración', type: 'view' },
    ],
  },
  {
    id: 'audit',
    label: 'Auditoría',
    category: 'Sistema',
    hasSubmenu: false,
    permissions: [
      { id: 'audit-view', label: 'Ver Auditoría', type: 'view' },
      { id: 'audit-export', label: 'Exportar Auditoría', type: 'edit' },
    ],
  },
];

const ACTION_SUFFIX_REGEX = /-(view|edit|create|delete|export)$/;

/** Quita el sufijo de acción de un permiso: 'inventory-view' → 'inventory'. */
export function stripPermissionAction(permissionId: string): string {
  return permissionId.replace(ACTION_SUFFIX_REGEX, '');
}

/** Mapa de ids de submenú por módulo, para detectar configuraciones granulares. */
export const SUBMENU_IDS_BY_MODULE: Record<string, Set<string>> = (() => {
  const map: Record<string, Set<string>> = {};
  PERMISSION_TREE.forEach(menu => {
    if (menu.submenu?.length) {
      map[menu.id] = new Set(menu.submenu.map(sub => sub.id));
    }
  });
  return map;
})();

/**
 * Indica si un conjunto de permisos contiene opciones internas explícitas de
 * un módulo (por ejemplo 'inventory-tecnologia-view'). En ese caso el permiso
 * general del módulo no debe heredarse a los demás submenús.
 */
export function hasGranularSubmenus(moduleId: string, permissionIds: string[]): boolean {
  const knownSubmenus = SUBMENU_IDS_BY_MODULE[moduleId];
  if (!knownSubmenus) return false;
  return permissionIds.some(id => {
    const base = stripPermissionAction(id);
    return base !== id && knownSubmenus.has(base);
  });
}

/** Todos los ids de permiso representables en el árbol. */
export function getAllPermissionIds(): string[] {
  const ids: string[] = [];
  PERMISSION_TREE.forEach(menu => {
    menu.permissions.forEach(permission => ids.push(permission.id));
    menu.submenu?.forEach(sub => {
      ids.push(`${sub.id}-view`);
      ids.push(`${sub.id}-edit`);
    });
  });
  return ids;
}

/** Ids de permiso de una categoría ('Principal', 'Operativo', ...). */
export function getPermissionIdsForCategory(category: string): string[] {
  const ids: string[] = [];
  PERMISSION_TREE
    .filter(menu => menu.category === category)
    .forEach(menu => {
      menu.permissions.forEach(permission => ids.push(permission.id));
      menu.submenu?.forEach(sub => {
        ids.push(`${sub.id}-view`);
        ids.push(`${sub.id}-edit`);
      });
    });
  return ids;
}

/** Ids de submenú de un módulo para una acción concreta. */
export function getSubmenuPermissionIds(menuId: string, type: PermissionAction): string[] {
  const menu = PERMISSION_TREE.find(item => item.id === menuId);
  return (menu?.submenu ?? []).map(sub => `${sub.id}-${type}`);
}

/**
 * Ids que representan "Editar" en un módulo, incluidos crear/eliminar/exportar
 * cuando el módulo los define. La interfaz muestra un único checkbox de edición.
 */
export function getModuleEditPermissionIds(menuId: string): string[] {
  const menu = PERMISSION_TREE.find(item => item.id === menuId);
  const ids = (menu?.permissions ?? [])
    .filter(permission => permission.type === 'edit')
    .map(permission => permission.id);
  return ids.length > 0 ? ids : [`${menuId}-edit`];
}

/** Indica si el conjunto de permisos incluye algún permiso de edición del módulo. */
export function hasModuleEditPermission(permissionIds: string[], menuId: string): boolean {
  return getModuleEditPermissionIds(menuId).some(id => permissionIds.includes(id));
}

/** Agrega o quita permisos de una lista sin mutarla. */
export function setPermissionChecked(
  current: string[],
  ids: string | string[],
  checked: boolean
): string[] {
  const list = Array.isArray(ids) ? ids : [ids];
  const next = new Set(current);
  list.forEach(id => {
    if (checked) next.add(id);
    else next.delete(id);
  });
  return Array.from(next);
}

/**
 * Expande los permisos por defecto de un rol a las opciones del árbol.
 * Si el rol puede ver un módulo, se marcan también todas sus opciones internas
 * para reflejar el acceso amplio que otorgan los permisos por defecto.
 * No usar sobre una configuración guardada: usa `normalizeRolePermissions`.
 */
export function expandRolePermissions(rolePermissions: string[]): string[] {
  const ids = new Set(rolePermissions);

  PERMISSION_TREE.forEach(menu => {
    menu.permissions.forEach(permission => {
      if (rolePermissions.includes(permission.id)) ids.add(permission.id);
    });

    const canViewModule = rolePermissions.includes(`${menu.id}-view`);
    const canEditModule = hasModuleEditPermission(rolePermissions, menu.id);

    // Editar implica poder ver el módulo.
    if (canEditModule) ids.add(`${menu.id}-view`);

    menu.submenu?.forEach(sub => {
      if (canViewModule || canEditModule || rolePermissions.includes(`${sub.id}-view`)) {
        ids.add(`${sub.id}-view`);
      }
      if (canEditModule || rolePermissions.includes(`${sub.id}-edit`)) ids.add(`${sub.id}-edit`);
    });
  });

  return Array.from(ids);
}

/**
 * Prepara una configuración guardada sin ampliarla de más: respeta la selección
 * explícita de submenús y solo expande los módulos que no tienen submenús
 * explícitos (esos módulos otorgan acceso amplio a todo su submenú).
 */
export function normalizeRolePermissions(permissionIds: string[]): string[] {
  const ids = new Set(permissionIds);

  PERMISSION_TREE.forEach(menu => {
    const hasExplicitSubmenus = (menu.submenu ?? []).some(
      sub =>
        permissionIds.includes(`${sub.id}-view`) ||
        permissionIds.includes(`${sub.id}-edit`)
    );

    const canEditModule = hasModuleEditPermission(permissionIds, menu.id);
    if (canEditModule) ids.add(`${menu.id}-view`);
    const canViewModule = ids.has(`${menu.id}-view`) || canEditModule;

    menu.submenu?.forEach(sub => {
      const canViewSub =
        (!hasExplicitSubmenus && canViewModule) ||
        permissionIds.includes(`${sub.id}-view`) ||
        permissionIds.includes(`${sub.id}-edit`);
      if (canViewSub) ids.add(`${sub.id}-view`);

      if (
        (!hasExplicitSubmenus && canEditModule) ||
        permissionIds.includes(`${sub.id}-edit`)
      ) {
        ids.add(`${sub.id}-edit`);
      }
    });
  });

  return Array.from(ids);
}

/** Activa/desactiva un módulo completo (incluye sus opciones internas). */
export function toggleModulePermission(
  current: string[],
  menuId: string,
  type: PermissionAction,
  checked: boolean
): string[] {
  const editIds = getModuleEditPermissionIds(menuId);
  const submenuEditIds = getSubmenuPermissionIds(menuId, 'edit');
  const viewIds = [`${menuId}-view`, ...getSubmenuPermissionIds(menuId, 'view')];

  if (type === 'edit') {
    let next = setPermissionChecked(current, [...editIds, ...submenuEditIds], checked);

    // Editar implica poder ver.
    if (checked) {
      next = setPermissionChecked(next, viewIds, true);
    }

    return next;
  }

  // Ver solo activa/desactiva la lectura.
  if (checked) {
    return setPermissionChecked(current, viewIds, true);
  }

  // Si se quita la visualización, se quita también la edición.
  return setPermissionChecked(current, [...viewIds, ...editIds, ...submenuEditIds], false);
}

/** Activa/desactiva una opción interna de un módulo. */
export function toggleSubmenuPermission(
  current: string[],
  menuId: string,
  submenuId: string,
  type: PermissionAction,
  checked: boolean
): string[] {
  if (checked) {
    let next = setPermissionChecked(current, `${submenuId}-${type}`, true);
    if (type === 'edit') {
      next = setPermissionChecked(next, `${submenuId}-view`, true);
    }
    return next;
  }

  // Al quitar una opción interna se quitan también los permisos generales del
  // módulo para que la configuración granular realmente restrinja el acceso.
  const moduleEditIds = getModuleEditPermissionIds(menuId);

  if (type === 'edit') {
    return setPermissionChecked(
      current,
      [`${submenuId}-edit`, ...moduleEditIds],
      false
    );
  }

  return setPermissionChecked(
    current,
    [`${submenuId}-view`, `${submenuId}-edit`, `${menuId}-view`, ...moduleEditIds],
    false
  );
}

/** Activa/desactiva todos los permisos de una categoría. */
export function toggleCategoryPermissions(
  current: string[],
  category: string,
  checked: boolean
): string[] {
  return setPermissionChecked(current, getPermissionIdsForCategory(category), checked);
}

/** Activa o limpia todos los permisos del árbol. */
export function toggleAllPermissions(current: string[], checked: boolean): string[] {
  if (!checked) return [];
  return setPermissionChecked(current, getAllPermissionIds(), true);
}
