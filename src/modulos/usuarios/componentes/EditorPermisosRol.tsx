import { useState } from 'react';
import {
  CheckSquare,
  ChevronRight,
  Lock,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { supabase } from '../../../compartido/servicios/supabase';
import { getRoleColorHex } from '../../../compartido/roles';
import { useAuth } from '../../../aplicacion/proveedores/ContextoAutenticacion';
import { useRoles } from '../../../aplicacion/proveedores/ContextoRoles';
import { useNotify } from '../../../compartido/ganchos/useNotificar';
import {
  PERMISSION_CATEGORIES,
  PERMISSION_TREE,
  expandRolePermissions,
  hasModuleEditPermission,
  normalizeRolePermissions,
  toggleAllPermissions,
  toggleCategoryPermissions,
  toggleModulePermission,
  toggleSubmenuPermission,
} from '../../../compartido/permisos';
import {
  ROLE_COLOR_OPTIONS,
  ROLE_ICON_OPTIONS,
  RoleIcon,
  getRoleBadgeStyle,
  getRoleSolidStyle,
} from '../../../compartido/componentes/interfaz/RolVisual';
import DetailModal, { DetailModalBody, DetailModalFooter, DetailModalHeader } from '../../../compartido/componentes/interfaz/ModalDetalle';

type RolePermissionsEditorProps = {
  /** 'create' para un rol nuevo; 'edit' (por defecto) para configurar uno existente. */
  mode?: 'create' | 'edit';
  role?: string;
  usersCount?: number;
  customUsersCount?: number;
  onClose: () => void;
};

const inputClass =
  'w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400';

function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export default function RolePermissionsEditor({
  mode = 'edit',
  role,
  usersCount = 0,
  customUsersCount = 0,
  onClose,
}: RolePermissionsEditorProps) {
  const isCreate = mode === 'create';
  const roleId = role ?? '';

  const { getRolePermissions, rolePermissions, refreshRolePermissions } = useAuth();
  const {
    roles,
    tableReady,
    refreshRoles,
    getRoleDefinition,
    getRoleLabel,
  } = useRoles();
  const { success: notifySuccess, error: notifyError, confirm } = useNotify();

  const definition = roleId ? getRoleDefinition(roleId) : undefined;
  const isSuperAdmin = roleId === 'super_admin';
  const isSystem = definition?.isSystem ?? false;
  const hasOverride = !isCreate && Object.prototype.hasOwnProperty.call(rolePermissions, roleId);
  const canEditMetadata = isCreate || !isSuperAdmin;
  const canDelete = !isCreate && !isSystem && !isSuperAdmin;

  const roleLabel = isCreate ? 'Nuevo rol' : getRoleLabel(roleId);

  const [label, setLabel] = useState(definition?.label ?? '');
  const [slug, setSlug] = useState(roleId);
  const [description, setDescription] = useState(definition?.description ?? '');
  const [color, setColor] = useState(definition?.color ?? '#2563eb');
  const [icon, setIcon] = useState(definition?.icon ?? 'shield');
  const [slugTouched, setSlugTouched] = useState(false);

  const [permissions, setPermissions] = useState<string[]>(() => {
    if (isCreate) return [];
    const rolePerms = getRolePermissions(roleId);
    return hasOverride
      ? normalizeRolePermissions(rolePerms)
      : expandRolePermissions(rolePerms);
  });
  const [expandedMenus, setExpandedMenus] = useState<Set<string>>(
    () => new Set(PERMISSION_TREE.filter(menu => menu.hasSubmenu).map(menu => menu.id))
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleLabelChange = (value: string) => {
    setLabel(value);
    if (isCreate && !slugTouched) setSlug(slugify(value));
  };

  const toggleMenu = (menuId: string) => {
    const next = new Set(expandedMenus);
    if (next.has(menuId)) next.delete(menuId);
    else next.add(menuId);
    setExpandedMenus(next);
  };

  const handleMenuPermissionToggle = (menuId: string, type: 'view' | 'edit', checked: boolean) => {
    setPermissions(prev => toggleModulePermission(prev, menuId, type, checked));
  };

  const handleSubmenuPermissionToggle = (
    menuId: string,
    submenuId: string,
    type: 'view' | 'edit',
    checked: boolean
  ) => {
    setPermissions(prev => toggleSubmenuPermission(prev, menuId, submenuId, type, checked));
  };

  const validate = (): string | null => {
    if (!label.trim()) return 'Ingresa el nombre del rol.';

    if (isCreate) {
      const targetId = slug.trim();
      if (!targetId) return 'Ingresa el identificador del rol.';
      if (!/^[a-z][a-z0-9_]*$/.test(targetId)) {
        return 'El identificador solo puede usar letras minúsculas, números y guiones bajos, y debe empezar con una letra.';
      }
      if (roles.some(item => item.id === targetId)) {
        return 'Ya existe un rol con ese identificador. Elige otro.';
      }
    }

    return null;
  };

  const handleSave = async () => {
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    const targetId = isCreate ? slug.trim() : roleId;
    setSaving(true);
    setError('');

    try {
      const { error: roleError } = await supabase
        .from('roles')
        .upsert(
          {
            id: targetId,
            label: label.trim(),
            description: description.trim(),
            color,
            icon,
            is_system: isCreate ? false : isSystem,
            sort_order: isCreate
              ? Math.max(0, ...roles.map(item => item.sortOrder)) + 10
              : (definition?.sortOrder ?? 900),
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' }
        );

      if (roleError) throw roleError;

      const { error: saveError } = await supabase
        .from('role_permissions')
        .upsert(
          {
            role: targetId,
            permissions: Array.from(new Set(permissions)),
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'role' }
        );

      if (saveError) throw saveError;

      await Promise.all([refreshRoles(), refreshRolePermissions()]);
      notifySuccess(
        isCreate ? `Rol ${label.trim()} creado correctamente` : `Rol ${label.trim()} actualizado correctamente`,
        isCreate ? 'Rol creado' : 'Rol actualizado'
      );
      onClose();
    } catch (err: any) {
      const message = err?.message || 'Error desconocido';
      setError(
        isCreate
          ? `No se pudo crear el rol. Verifica que la migración de "roles" esté aplicada. (${message})`
          : `No se pudieron guardar los cambios. Verifica que las migraciones de "roles" y "role_permissions" estén aplicadas. (${message})`
      );
      notifyError(message, 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  const handleRestoreDefaults = async () => {
    if (!hasOverride) {
      setPermissions(expandRolePermissions(getRolePermissions(roleId)));
      return;
    }

    const confirmed = await confirm(
      `Se eliminará la configuración personalizada de ${roleLabel} y se usarán los permisos por defecto del sistema.`,
      'Restaurar valores por defecto'
    );
    if (!confirmed) return;

    setSaving(true);
    setError('');
    try {
      const { error: deleteError } = await supabase
        .from('role_permissions')
        .delete()
        .eq('role', roleId);

      if (deleteError) throw deleteError;

      await refreshRolePermissions();
      notifySuccess(`Se restauraron los permisos por defecto de ${roleLabel}`, 'Valores restaurados');
      onClose();
    } catch (err: any) {
      const message = err?.message || 'Error desconocido';
      setError(`No se pudieron restaurar los permisos. (${message})`);
      notifyError(message, 'Error al restaurar');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!canDelete) return;

    if (usersCount > 0) {
      notifyError(
        'Reasigna los usuarios de este rol a otro antes de eliminarlo.',
        'No se puede eliminar el rol'
      );
      return;
    }

    const confirmed = await confirm(
      `¿Eliminar el rol ${roleLabel} y su configuración de permisos? Esta acción no se puede deshacer.`,
      'Eliminar rol'
    );
    if (!confirmed) return;

    setSaving(true);
    setError('');
    try {
      const { error: permissionsError } = await supabase
        .from('role_permissions')
        .delete()
        .eq('role', roleId);
      if (permissionsError) throw permissionsError;

      const { error: deleteError } = await supabase
        .from('roles')
        .delete()
        .eq('id', roleId);
      if (deleteError) throw deleteError;

      await Promise.all([refreshRoles(), refreshRolePermissions()]);
      notifySuccess(`Rol ${roleLabel} eliminado`, 'Rol eliminado');
      onClose();
    } catch (err: any) {
      const message = err?.message || 'Error desconocido';
      setError(`No se pudo eliminar el rol. (${message})`);
      notifyError(message, 'Error al eliminar');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DetailModal maxWidth="5xl" onClose={onClose} closeOnBackdrop>
      <DetailModalHeader>
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="w-10 h-10 shrink-0 flex items-center justify-center text-white" style={getRoleSolidStyle(color)}>
            {isSuperAdmin ? <Lock size={20} /> : <RoleIcon icon={icon} size={20} />}
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-normal text-white uppercase tracking-tight truncate">
              {isCreate ? 'Crear nuevo rol' : `Permisos del rol · ${roleLabel}`}
            </h2>
            <p className="text-[10px] font-normal text-slate-300 uppercase tracking-wide mt-0.5">
              {isCreate
                ? 'Define el nombre, estilo y accesos del nuevo rol'
                : `${usersCount} usuario(s) con este rol${customUsersCount > 0 ? ` · ${customUsersCount} con permisos individuales` : ''}`}
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center shrink-0 text-white/50 hover:text-white hover:bg-white/10 transition-all"
          aria-label="Cerrar"
        >
          <X size={20} />
        </button>
      </DetailModalHeader>

      <DetailModalBody>
        <div className="space-y-6">
          {isCreate ? (
            <div className="bg-blue-50 border border-blue-200 p-3 sm:p-4 text-[11px] sm:text-xs text-blue-900 leading-relaxed">
              <strong>Configura el nuevo rol.</strong> Puede usar los mismos módulos y submenús que
              los roles existentes. Después asígnelo a los usuarios desde la pestaña “Usuarios”.
              {!tableReady && (
                <span className="block mt-1 text-amber-700">
                  La tabla de roles aún no está disponible. Aplica la migración antes de guardar.
                </span>
              )}
            </div>
          ) : (
            <div className="bg-blue-50 border border-blue-200 p-3 sm:p-4 text-[11px] sm:text-xs text-blue-900 leading-relaxed">
              <strong>Estos permisos son la base del rol.</strong> Los usuarios con permisos
              personalizados mantienen su configuración individual y esta prevalece sobre el rol.
              {roleId === 'personalizado' && (
                <span className="block mt-1">
                  Este rol es la base de los usuarios marcados como <strong>Personalizado</strong>;
                  puedes dejarlo sin accesos y configurar cada usuario por separado.
                </span>
              )}
              {customUsersCount > 0 && (
                <span className="block mt-1">
                  Hay {customUsersCount} usuario(s) con permisos individuales que no se verán afectados.
                </span>
              )}
            </div>
          )}

          {canEditMetadata && (
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-4">
              <div>
                <h3 className="text-[11px] font-black uppercase tracking-widest text-[#002855]">
                  Identidad del rol
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Personaliza el nombre, la descripción y la apariencia del rol en todo el sistema.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="block">
                  <span className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    Nombre visible
                  </span>
                  <input
                    type="text"
                    value={label}
                    onChange={e => handleLabelChange(e.target.value)}
                    className={inputClass}
                    placeholder="Ej. Coordinación de Operaciones"
                  />
                </label>

                <label className="block">
                  <span className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    Identificador
                  </span>
                  <input
                    type="text"
                    value={slug}
                    disabled={!isCreate}
                    onChange={e => { setSlugTouched(true); setSlug(slugify(e.target.value)); }}
                    className={`${inputClass} disabled:bg-slate-100 disabled:text-slate-500 font-mono`}
                    placeholder="ej. coordinacion_operaciones"
                  />
                  {isCreate && (
                    <span className="block text-[10px] text-slate-400 mt-1">
                      Se genera automáticamente desde el nombre. No podrá cambiarse después.
                    </span>
                  )}
                </label>

                <label className="block md:col-span-2">
                  <span className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    Descripción
                  </span>
                  <textarea
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    className={`${inputClass} min-h-[70px] resize-y`}
                    placeholder="Breve descripción de las responsabilidades del rol"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <span className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-2">
                    Color
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {ROLE_COLOR_OPTIONS.map(option => (
                      <button
                        key={option.key}
                        type="button"
                        onClick={() => setColor(option.key)}
                        title={option.label}
                        aria-label={`Color ${option.label}`}
                        className={`w-7 h-7 border-2 transition-all ${
                          getRoleColorHex(color).toLowerCase() === option.key.toLowerCase()
                            ? 'border-slate-900 ring-2 ring-slate-300 scale-110'
                            : 'border-white hover:scale-105'
                        }`}
                        style={{ backgroundColor: option.key }}
                      />
                    ))}
                    <label
                      className="w-7 h-7 border-2 border-white cursor-pointer relative overflow-hidden"
                      title="Color personalizado"
                      aria-label="Color personalizado"
                    >
                      <input
                        type="color"
                        value={getRoleColorHex(color)}
                        onChange={e => setColor(e.target.value)}
                        className="absolute -inset-2 w-11 h-11 cursor-pointer border-0 p-0 bg-transparent"
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <span className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-2">
                    Icono
                  </span>
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
                    {ROLE_ICON_OPTIONS.map(option => (
                      <button
                        key={option.key}
                        type="button"
                        onClick={() => setIcon(option.key)}
                        title={option.label}
                        aria-label={`Icono ${option.label}`}
                        className={`w-8 h-8 flex items-center justify-center border transition-colors ${
                          icon === option.key
                            ? 'bg-blue-600 text-white border-blue-700'
                            : 'bg-white text-slate-500 border-slate-200 hover:border-blue-300 hover:text-blue-600'
                        }`}
                      >
                        <option.icon size={15} />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 bg-white border border-slate-200 px-3 py-2">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  Vista previa
                </span>
                <div className="w-8 h-8 flex items-center justify-center text-white" style={getRoleSolidStyle(color)}>
                  <RoleIcon icon={icon} size={16} />
                </div>
                <span
                  className={`px-2 py-0.5 text-[10px] font-semibold ${getRoleBadgeStyle(color).className}`}
                  style={getRoleBadgeStyle(color).style}
                >
                  {label || 'Nombre del rol'}
                </span>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between flex-wrap gap-2">
            <p className="text-sm text-slate-600">
              <span className="font-semibold text-[#002855]">{permissions.length}</span> permisos
              seleccionados. Marca <strong>Ver</strong> para lectura y <strong>Editar</strong> para
              crear, modificar o eliminar.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPermissions(prev => toggleAllPermissions(prev, true))}
                className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors"
              >
                <CheckSquare size={14} /> Marcar todos
              </button>
              <button
                type="button"
                onClick={() => setPermissions(prev => toggleAllPermissions(prev, false))}
                className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-slate-600 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X size={14} /> Quitar todos
              </button>
            </div>
          </div>

          <div className="space-y-6">
            {PERMISSION_CATEGORIES.map(category => (
              <div key={category} className="space-y-4">
                <div className="flex items-center justify-between border-b border-gray-200 pb-2">
                  <h4 className="text-sm font-normal text-gray-900 uppercase tracking-wider">
                    {category}
                  </h4>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPermissions(prev => toggleCategoryPermissions(prev, category, true))}
                      className="text-[10px] font-semibold text-emerald-600 hover:text-emerald-800 hover:underline"
                    >
                      Marcar todo
                    </button>
                    <button
                      type="button"
                      onClick={() => setPermissions(prev => toggleCategoryPermissions(prev, category, false))}
                      className="text-[10px] font-semibold text-slate-500 hover:text-slate-700 hover:underline"
                    >
                      Quitar todo
                    </button>
                  </div>
                </div>

                {PERMISSION_TREE
                  .filter(menu => menu.category === category)
                  .map(menu => (
                    <div key={menu.id} className="bg-gray-50 rounded-lg p-4 space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {menu.hasSubmenu && (
                            <button
                              type="button"
                              onClick={() => toggleMenu(menu.id)}
                              className="p-1 text-gray-400 hover:text-gray-600 transition-colors shrink-0"
                              aria-label={`Expandir ${menu.label}`}
                            >
                              <ChevronRight
                                size={16}
                                className={`transition-transform ${expandedMenus.has(menu.id) ? 'rotate-90' : ''}`}
                              />
                            </button>
                          )}
                          <span className="font-medium text-gray-900">{menu.label}</span>
                        </div>

                        <div className="flex items-center gap-4 shrink-0">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={permissions.includes(`${menu.id}-view`) || hasModuleEditPermission(permissions, menu.id)}
                              onChange={e => handleMenuPermissionToggle(menu.id, 'view', e.target.checked)}
                              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <span className="text-sm text-gray-700">Ver</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={hasModuleEditPermission(permissions, menu.id)}
                              onChange={e => handleMenuPermissionToggle(menu.id, 'edit', e.target.checked)}
                              title="Incluye crear, editar y eliminar en este módulo"
                              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <span className="text-sm text-gray-700">Editar</span>
                          </label>
                        </div>
                      </div>

                      {menu.hasSubmenu && expandedMenus.has(menu.id) && (
                        <div className="ml-6 space-y-2 border-l-2 border-gray-200 pl-4">
                          {menu.submenu?.map(submenu => (
                            <div key={submenu.id} className="flex items-center justify-between py-2">
                              <span className="text-sm text-gray-600">{submenu.label}</span>
                              <div className="flex items-center gap-4">
                                <label className="flex items-center gap-2 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={permissions.includes(`${submenu.id}-view`)}
                                    onChange={e => handleSubmenuPermissionToggle(menu.id, submenu.id, 'view', e.target.checked)}
                                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                  />
                                  <span className="text-xs text-gray-600">Ver</span>
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={permissions.includes(`${submenu.id}-edit`)}
                                    onChange={e => handleSubmenuPermissionToggle(menu.id, submenu.id, 'edit', e.target.checked)}
                                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                  />
                                  <span className="text-xs text-gray-600">Editar</span>
                                </label>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            ))}
          </div>

          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3 text-xs">
              {error}
            </div>
          )}
        </div>
      </DetailModalBody>

      <DetailModalFooter>
        <div className="flex items-center gap-2 mr-auto">
          {!isCreate && isSystem && (
            <button
              type="button"
              onClick={handleRestoreDefaults}
              disabled={saving}
              className="flex items-center justify-center gap-2 px-3 py-2 text-[10px] font-semibold uppercase tracking-widest text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 transition-all"
              title={hasOverride ? 'Eliminar la configuración guardada y usar los valores por defecto' : 'Restablecer la selección actual a los valores por defecto'}
            >
              <RotateCcw size={14} /> {hasOverride ? 'Restaurar valores por defecto' : 'Restablecer selección'}
            </button>
          )}
          {canDelete && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={saving}
              className="flex items-center justify-center gap-2 px-3 py-2 text-[10px] font-semibold uppercase tracking-widest text-rose-600 bg-white border border-rose-200 hover:bg-rose-50 disabled:opacity-50 transition-all"
            >
              <Trash2 size={14} /> Eliminar rol
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="px-5 py-2 text-[10px] font-semibold uppercase tracking-widest text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 transition-all"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="flex items-center justify-center gap-2 px-6 py-2 text-[10px] font-semibold uppercase tracking-widest text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 transition-all shadow-lg"
          >
            <Save size={14} /> {saving ? 'Guardando...' : isCreate ? 'Crear rol' : 'Guardar cambios'}
          </button>
        </div>
      </DetailModalFooter>
    </DetailModal>
  );
}
