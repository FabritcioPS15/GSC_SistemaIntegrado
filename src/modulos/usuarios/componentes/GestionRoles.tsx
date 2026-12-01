import { useEffect, useMemo, useState } from 'react';
import { Crown, Eye, Lock, Pencil, Plus, Settings } from 'lucide-react';
import { supabase } from '../../../compartido/servicios/supabase';
import { useAuth } from '../../../aplicacion/proveedores/ContextoAutenticacion';
import { useRoles } from '../../../aplicacion/proveedores/ContextoRoles';
import { PERMISSION_TREE } from '../../../compartido/permisos';
import {
  RoleIcon,
  getRoleBadgeStyle,
  getRoleSolidStyle,
} from '../../../compartido/componentes/interfaz/RolVisual';
import RolePermissionsEditor from './EditorPermisosRol';

type RoleUser = {
  role: string;
  permissions?: string[] | null;
};

type RoleManagementProps = {
  /** Si no se proporciona, el componente consulta los usuarios directamente. */
  users?: RoleUser[];
  canEdit: boolean;
};

function summarizeRolePermissions(permissions: string[]) {
  const isSuperAdmin = permissions.includes('*');
  let viewModules = 0;
  let editModules = 0;

  PERMISSION_TREE.forEach(menu => {
    const hasView = isSuperAdmin || permissions.some(
      permission => permission === `${menu.id}-view` || permission.startsWith(`${menu.id}-`)
    );
    const hasEdit = isSuperAdmin || permissions.some(
      permission =>
        permission.startsWith(`${menu.id}-`) &&
        /-(edit|create|delete|export)$/.test(permission)
    );

    if (hasView) viewModules++;
    if (hasEdit) editModules++;
  });

  return { viewModules, editModules };
}

export default function RoleManagement({ users, canEdit }: RoleManagementProps) {
  const { getRolePermissions, rolePermissions } = useAuth();
  const { roles, tableReady } = useRoles();
  const [editingRole, setEditingRole] = useState<string | null>(null);
  const [creatingRole, setCreatingRole] = useState(false);
  const [fetchedUsers, setFetchedUsers] = useState<RoleUser[]>([]);

  useEffect(() => {
    if (users) return;

    let cancelled = false;
    const loadUsers = async () => {
      const { data, error } = await supabase
        .from('users')
        .select('role, permissions');

      if (!error && data && !cancelled) {
        setFetchedUsers(data as RoleUser[]);
      }
    };

    loadUsers();
    return () => {
      cancelled = true;
    };
  }, [users]);

  const roleUsers = users ?? fetchedUsers;

  const stats = useMemo(() => {
    const result: Record<string, { users: number; custom: number }> = {};
    roles.forEach(role => {
      result[role.id] = { users: 0, custom: 0 };
    });

    roleUsers.forEach(user => {
      if (!result[user.role]) result[user.role] = { users: 0, custom: 0 };
      result[user.role].users += 1;
      if (Array.isArray(user.permissions) && user.permissions.length > 0) {
        result[user.role].custom += 1;
      }
    });

    return result;
  }, [roleUsers, roles]);

  return (
    <div className="space-y-5">
      <div className="bg-blue-50 border border-blue-200 p-4 text-xs sm:text-sm text-blue-900 leading-relaxed">
        <p>
          <strong>Configura lo que cada rol puede ver y editar.</strong> Puedes crear nuevos roles,
          elegir su color e icono y ajustar sus permisos. Los cambios aplican a los usuarios con ese
          rol que no tengan permisos individuales.
        </p>
        <p className="mt-1 text-blue-800/80">
          Los permisos personalizados de un usuario siempre tienen prioridad. El rol{' '}
          <strong>Personalizado</strong> sirve como base para los usuarios de ese tipo.
        </p>
        {!tableReady && (
          <p className="mt-2 text-amber-700">
            La tabla de roles no está disponible. Aplica la migración{' '}
            <code>20261130000003_roles_personalizados.sql</code> para guardar roles nuevos o
            personalizar su apariencia.
          </p>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
          {roles.length} roles configurados
        </p>
        <button
          type="button"
          onClick={() => setCreatingRole(true)}
          disabled={!canEdit}
          className="flex items-center gap-2 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-white bg-[#002855] hover:bg-blue-900 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          title={canEdit ? 'Crear un nuevo rol' : 'No tienes permiso para crear roles'}
        >
          <Plus size={14} /> Crear rol
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {roles.map(role => {
          const roleId = role.id;
          const effectivePermissions = getRolePermissions(roleId);
          const { viewModules, editModules } = summarizeRolePermissions(effectivePermissions);
          const roleStats = stats[roleId] ?? { users: 0, custom: 0 };
          const hasOverride = Object.prototype.hasOwnProperty.call(rolePermissions, roleId);
          const isSuperAdmin = roleId === 'super_admin';

          return (
            <div
              key={roleId}
              className="bg-white border border-slate-200 shadow-sm hover:shadow-md transition-all flex flex-col overflow-hidden"
            >
              <div className="p-5 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 shrink-0 text-white flex items-center justify-center" style={getRoleSolidStyle(role.color)}>
                      {isSuperAdmin ? <Crown size={20} /> : <RoleIcon icon={role.icon} size={20} />}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-[13px] font-black text-[#002855] uppercase tracking-tight truncate">
                        {role.label}
                      </h3>
                      <span
                        className={`inline-flex mt-1 px-2 py-0.5 text-[10px] font-semibold ${getRoleBadgeStyle(role.color).className}`}
                        style={getRoleBadgeStyle(role.color).style}
                      >
                        {roleId}
                      </span>
                    </div>
                  </div>
                  <span className="shrink-0 text-[10px] font-semibold text-slate-500 bg-slate-50 border border-slate-200 px-2 py-1">
                    {roleStats.users} usuario{roleStats.users === 1 ? '' : 's'}
                  </span>
                </div>

                <p className="text-xs text-slate-500 mt-4 leading-relaxed min-h-[32px]">
                  {role.description || 'Sin descripción.'}
                </p>

                <div className="grid grid-cols-2 gap-2 mt-4">
                  <div className="border border-slate-200 bg-slate-50 p-2.5">
                    <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                      <Eye size={12} /> Lectura
                    </div>
                    <p className="text-lg font-black text-[#002855] mt-1">
                      {isSuperAdmin ? 'Todo' : `${viewModules}`}
                      {!isSuperAdmin && <span className="text-[10px] font-medium text-slate-400"> módulos</span>}
                    </p>
                  </div>
                  <div className="border border-slate-200 bg-slate-50 p-2.5">
                    <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                      <Pencil size={12} /> Edición
                    </div>
                    <p className="text-lg font-black text-[#002855] mt-1">
                      {isSuperAdmin ? 'Todo' : `${editModules}`}
                      {!isSuperAdmin && <span className="text-[10px] font-medium text-slate-400"> módulos</span>}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 mt-3">
                  <span className={`text-[10px] font-semibold px-2 py-0.5 border ${hasOverride
                    ? 'text-blue-700 bg-blue-50 border-blue-200'
                    : 'text-slate-500 bg-slate-50 border-slate-200'}`}
                  >
                    {hasOverride
                      ? 'Configurado manualmente'
                      : roleId === 'personalizado'
                        ? 'Sin configuración base'
                        : 'Valores por defecto'}
                  </span>
                  <span className={`text-[10px] font-semibold px-2 py-0.5 border ${
                    role.isSystem
                      ? 'text-slate-500 bg-slate-50 border-slate-200'
                      : 'text-fuchsia-700 bg-fuchsia-50 border-fuchsia-200'
                  }`}>
                    {role.isSystem ? 'Rol del sistema' : 'Rol personalizado'}
                  </span>
                  {roleStats.custom > 0 && (
                    <span className="text-[10px] text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5">
                      {roleStats.custom} con permisos propios
                    </span>
                  )}
                </div>
              </div>

              <div className="px-5 py-3 bg-slate-50/60 border-t border-slate-200">
                {isSuperAdmin ? (
                  <span className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    <Lock size={13} /> Acceso total no editable
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditingRole(roleId)}
                    disabled={!canEdit}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 text-[10px] font-black uppercase tracking-wider bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    title={canEdit ? 'Configurar rol y permisos' : 'No tienes permiso para editar roles'}
                  >
                    <Settings size={14} /> Configurar rol
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {creatingRole && (
        <RolePermissionsEditor
          mode="create"
          onClose={() => setCreatingRole(false)}
        />
      )}

      {editingRole && (
        <RolePermissionsEditor
          role={editingRole}
          usersCount={stats[editingRole]?.users ?? 0}
          customUsersCount={stats[editingRole]?.custom ?? 0}
          onClose={() => setEditingRole(null)}
        />
      )}
    </div>
  );
}
