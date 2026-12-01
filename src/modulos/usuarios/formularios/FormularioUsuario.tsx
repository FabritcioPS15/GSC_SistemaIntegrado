import { useState, useEffect, useMemo } from 'react';
import { User, Eye, EyeOff, HelpCircle, X, ChevronRight, CheckSquare, Square } from 'lucide-react';
import { supabase, Location } from '../../../compartido/servicios/supabase';
import { useAuth } from '../../../aplicacion/proveedores/ContextoAutenticacion';
import { useRoles } from '../../../aplicacion/proveedores/ContextoRoles';
import { RoleIcon, getRoleBadgeStyle, getRoleSolidStyle } from '../../../compartido/componentes/interfaz/RolVisual';
import {
  PERMISSION_TREE,
  expandRolePermissions,
  hasModuleEditPermission,
  normalizeRolePermissions,
  toggleAllPermissions,
  toggleCategoryPermissions,
  toggleModulePermission,
  toggleSubmenuPermission,
} from '../../../compartido/permisos';
import MultiStepForm from '../../../compartido/componentes/formularios/FormularioMultipaso';
import { FormField, FormInput, FormSelect, FormTextarea } from '../../../compartido/componentes/formularios/FormularioBase';
import { useNotify } from '../../../compartido/ganchos/useNotificar';

type UserType = {
  id: string;
  full_name: string;
  email: string;
  username?: string;
  dni?: string;
  password?: string;
  role: string;
  location_id?: string;
  phone?: string;
  status: 'active' | 'inactive';
  notes?: string;
  permissions?: string[];
  created_at: string;
  updated_at: string;
};

type UserFormProps = {
  onClose: () => void;
  onSave: () => void;
  editUser?: UserType;
};

export default function UserForm({ onClose, onSave, editUser }: UserFormProps) {
  const { success: notifySuccess } = useNotify();
  const { getRolePermissions, rolePermissions } = useAuth();
  const { roles, getRoleDefinition } = useRoles();
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [hasSuperAdmin, setHasSuperAdmin] = useState(false);
  const [showRoleInfo, setShowRoleInfo] = useState(false);
  const [expandedMenus, setExpandedMenus] = useState<Set<string>>(new Set());

  const initialPermissions = Array.isArray(editUser?.permissions)
    ? Array.from(new Set(editUser.permissions))
    : [];

  const [customPermissionsMode, setCustomPermissionsMode] = useState<boolean>(
    () => initialPermissions.length > 0 || editUser?.role === 'personalizado'
  );

  const [formData, setFormData] = useState({
    full_name: editUser?.full_name || '',
    username: (editUser as any)?.username || '',
    email: editUser?.email || '',
    dni: editUser?.dni || '',
    password: '',
    role: editUser?.role || 'administradores',
    location_id: editUser?.location_id || '',
    phone: editUser?.phone || '',
    status: editUser?.status || 'active',
    notes: editUser?.notes || '',
    permissions: initialPermissions,
  });

  const availablePermissions = PERMISSION_TREE;

  // Roles disponibles: predefinidos + creados desde "Roles y permisos".
  const availableRoles = useMemo(
    () => roles.map(role => ({
      role: role.id,
      label: role.label,
      description: role.description,
      color: role.color,
      icon: role.icon,
    })),
    [roles]
  );

  useEffect(() => {
    fetchLocations();
    checkSuperAdminExists();
  }, []);

  useEffect(() => {
    // El rol "personalizado" siempre requiere configuración manual de permisos
    if (formData.role === 'personalizado') {
      setCustomPermissionsMode(true);
    }
  }, [formData.role]);

  const checkSuperAdminExists = async () => {
    const { data, error } = await supabase
      .from('users')
      .select('id')
      .eq('role', 'super_admin')
      .limit(1);

    if (!error && data && data.length > 0) {
      setHasSuperAdmin(true);
    }
  };

  const fetchLocations = async () => {
    const { data } = await supabase
      .from('locations')
      .select('*')
      .order('name');
    if (data) setLocations(data);
  };

  const validateEmail = (email: string): boolean => {
    if (!email) return false;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validatePassword = (password: string): boolean => {
    if (!password) return true;
    return password.length >= 6;
  };

  const checkDuplicateEmail = async (email: string, currentUserId?: string): Promise<boolean> => {
    if (!email) return false;

    const { data, error } = await supabase
      .from('users')
      .select('id')
      .eq('email', email);

    if (error) return false;

    if (currentUserId && data) {
      return !data.some(user => user.id !== currentUserId);
    }

    return data?.length === 0;
  };

  const checkSuperAdminAvailability = async (currentUserId?: string): Promise<boolean> => {
    if (formData.role !== 'super_admin') return true;

    const { data, error } = await supabase
      .from('users')
      .select('id')
      .eq('role', 'super_admin');

    if (error) return false;

    if (currentUserId && data) {
      return !data.some(user => user.id !== currentUserId);
    }

    return data?.length === 0;
  };

  const toggleMenu = (menuId: string) => {
    const newExpanded = new Set(expandedMenus);
    if (newExpanded.has(menuId)) {
      newExpanded.delete(menuId);
    } else {
      newExpanded.add(menuId);
    }
    setExpandedMenus(newExpanded);
  };

  const handleMenuPermissionToggle = (menuId: string, permissionType: 'view' | 'edit', checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      permissions: toggleModulePermission(prev.permissions, menuId, permissionType, checked),
    }));
  };

  const handleSubmenuPermissionToggle = (
    menuId: string,
    submenuId: string,
    permissionType: 'view' | 'edit',
    checked: boolean
  ) => {
    setFormData(prev => ({
      ...prev,
      permissions: toggleSubmenuPermission(prev.permissions, menuId, submenuId, permissionType, checked),
    }));
  };

  const setCategoryPermissions = (category: string, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      permissions: toggleCategoryPermissions(prev.permissions, category, checked),
    }));
  };

  const setAllPermissions = (checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      permissions: toggleAllPermissions(prev.permissions, checked),
    }));
  };

  // Permisos base del rol (configuración guardada o valores por defecto),
  // expandidos a las opciones del árbol para que el modo personalizado parta
  // de un estado coherente con lo que el rol puede ver realmente.
  const getRoleDefaultPermissionIds = (role: string): string[] => {
    const rolePerms = getRolePermissions(role);
    return Object.prototype.hasOwnProperty.call(rolePermissions, role)
      ? normalizeRolePermissions(rolePerms)
      : expandRolePermissions(rolePerms);
  };

  const handlePermissionsModeChange = (custom: boolean) => {
    setCustomPermissionsMode(custom);
    if (custom) {
      setFormData(prev => {
        if (prev.permissions.length > 0) return prev;
        return { ...prev, permissions: getRoleDefaultPermissionIds(prev.role) };
      });
    } else {
      setFormData(prev => ({ ...prev, permissions: [] }));
    }
  };

  const getRoleModuleLabels = (role: string): string[] => {
    if (role === 'super_admin') return ['Acceso total'];
    const rolePerms = getRolePermissions(role);
    const labelMap = new Map<string, string>();
    availablePermissions.forEach(p => {
      labelMap.set(p.id, p.label);
      p.submenu?.forEach(sub => labelMap.set(sub.id, sub.label));
    });
    const labels = new Set<string>();
    rolePerms.forEach(permId => {
      const base = permId.replace(/-(view|edit|create|delete|export)$/, '');
      labels.add(labelMap.get(base) || base);
    });
    return Array.from(labels);
  };

  const currentRoleModuleLabels = getRoleModuleLabels(formData.role);

  const getRoleAccessInfo = (role: string) => {
    const definition = getRoleDefinition(role);
    const dynamicInfo = {
      title: definition.label,
      description: definition.description || 'Rol configurado desde “Roles y permisos”.',
      accesses: getRoleModuleLabels(role),
    };

    switch (role) {
      case 'super_admin':
        return {
          title: definition.label,
          description: definition.description || 'Control total del sistema',
          accesses: [
            'Acceso completo a todos los módulos',
            'Gestión de usuarios y roles',
            'Configuración del sistema',
            'Reportes avanzados',
            'Copias de seguridad y restauración',
            'Auditoría completa del sistema'
          ]
        };
      case 'gerencia':
        return {
          title: definition.label,
          description: definition.description || 'Supervisión estratégica',
          accesses: [
            'Dashboard y métricas clave',
            'Reportes ejecutivos',
            'Aprobación de tickets críticos',
            'Visibilidad de todas las operaciones',
            'Análisis de rendimiento',
            'No puede modificar configuraciones del sistema'
          ]
        };
      case 'sistemas':
        return {
          title: definition.label,
          description: definition.description || 'Soporte técnico y mantenimiento',
          accesses: [
            'Gestión de servidores y equipos',
            'Soporte técnico avanzado',
            'Mantenimiento preventivo',
            'Configuración técnica',
            'Diagnóstico de problemas',
            'No puede gestionar usuarios'
          ]
        };
      case 'supervisores':
        return {
          title: definition.label,
          description: definition.description || 'Gestión operativa diaria',
          accesses: [
            'Gestión de tickets asignados',
            'Supervisión de personal',
            'Reportes operativos',
            'Coordinación de tareas',
            'Sin acceso a: Usuarios, Sedes, Servidores, Painpoints, Enviados, Inventario y Mantenimiento'
          ]
        };
      case 'administradores':
        return {
          title: definition.label,
          description: definition.description || 'Gestión administrativa',
          accesses: [
            'Gestión de usuarios básica',
            'Control de accesos',
            'Reportes administrativos',
            'Gestión de ubicaciones',
            'Soporte a usuarios',
            'No puede modificar roles de sistema'
          ]
        };
      case 'area_legal':
        return {
          title: definition.label,
          description: definition.description || 'Cumplimiento normativo y control de activos',
          accesses: [
            'Acceso a Sutran y visitas futuras',
            'Gestión de accesos MTC',
            'Control e historial de Flota Vehicular',
            'Consulta de Sedes de la organización',
            'Mesa de ayuda y creación de tickets',
            'Sin acceso a: Inventarios, Mantenimiento TI, Cámaras, Servidores, Checklists ni Painpoints'
          ]
        };
      case 'area_contable':
        return {
          title: definition.label,
          description: definition.description || 'Gestión contable y operativa',
          accesses: [
            'Dashboard principal',
            'Mesa de ayuda (tickets)',
            'Visualización de cámaras',
            'Flota vehicular (solo lectura)',
            'Consulta de sedes',
            'Sin acceso a: Inventario TI, Servidores, Usuarios, Painpoints, Sutran, MTC'
          ]
        };
      case 'personalizado':
        return {
          title: definition.label,
          description: definition.description || 'Acceso configurado según necesidades',
          accesses: [
            'Permisos configurados manualmente',
            'Acceso según asignación específica',
            'Funcionalidades limitadas',
            'Restricciones personalizadas'
          ]
        };
      default:
        return dynamicInfo;
    }
  };

  const handleSubmit = async () => {
    const requiredFields = ['full_name', 'email', 'role', 'status'];
    const newErrors: Record<string, string> = {};

    requiredFields.forEach(field => {
      if (!formData[field as keyof typeof formData]) {
        newErrors[field] = 'Este campo es requerido';
      }
    });

    if (formData.email && !validateEmail(formData.email)) {
      newErrors.email = 'Formato de email inválido';
    }

    if (formData.email) {
      const isEmailAvailable = await checkDuplicateEmail(formData.email, editUser?.id);
      if (!isEmailAvailable) {
        newErrors.email = 'Este email ya está registrado en el sistema';
      }
    }

    if (formData.password && !validatePassword(formData.password)) {
      newErrors.password = 'La contraseña debe tener al menos 6 caracteres';
    } else if (!editUser && !formData.password) {
      newErrors.password = 'La contraseña es requerida para nuevos usuarios (mínimo 6 caracteres)';
    }

    if (formData.password && confirmPassword && formData.password !== confirmPassword) {
      newErrors.confirmPassword = 'Las contraseñas no coinciden';
    }

    if (formData.role === 'super_admin') {
      const isAvailable = await checkSuperAdminAvailability(editUser?.id);
      if (!isAvailable) {
        newErrors.role = 'Ya existe un Super Administrador. Este rol es exclusivo y único.';
      }
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      // Mostrar un resumen visible aunque el usuario esté en el paso de Permisos.
      setErrors({
        ...newErrors,
        submit: `Revisa la información del usuario: ${Object.values(newErrors)[0]}`,
      });
      return;
    }

    setLoading(true);

    const dataToSave: any = {
      full_name: formData.full_name,
      username: formData.username || null,
      email: formData.email,
      dni: formData.dni || null,
      role: formData.role,
      location_id: formData.location_id || null,
      phone: formData.phone || null,
      status: formData.status,
      notes: formData.notes || null,
      permissions: customPermissionsMode ? Array.from(new Set(formData.permissions)) : [],
      updated_at: new Date().toISOString(),
    };

    if (formData.password && formData.password.trim() !== '') {
      dataToSave.password = formData.password;
    } else if (editUser) {
      // En edición, nunca enviar una contraseña vacía: conserva la actual en BD.
      delete dataToSave.password;
    }

    try {
      if (editUser) {
        const { error } = await supabase
          .from('users')
          .update(dataToSave)
          .eq('id', editUser.id);

        if (error) {
          setErrors({ submit: 'Error al actualizar el usuario: ' + error.message });
          setLoading(false);
          return;
        }
      } else {
        const { error } = await supabase
          .from('users')
          .insert([dataToSave]);

        if (error) {
          setErrors({ submit: 'Error al crear el usuario: ' + error.message });
          setLoading(false);
          return;
        }
      }

      setLoading(false);
      notifySuccess(editUser ? 'Usuario actualizado correctamente' : 'Usuario creado correctamente', editUser ? 'Actualizado' : 'Creado');
      onSave();
    } catch (err: any) {
      setErrors({ submit: 'Error inesperado: ' + err });
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;

    if (name === 'role') {
      if (value === 'personalizado') {
        setCustomPermissionsMode(true);
        setFormData(prev => ({ ...prev, role: value }));
      } else if (!customPermissionsMode) {
        setFormData(prev => ({ ...prev, role: value, permissions: [] }));
      } else {
        setFormData(prev => ({ ...prev, role: value }));
      }
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }

    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  return (
    <MultiStepForm
      title={editUser ? 'Editar Usuario' : 'Nuevo Usuario'}
      subtitle="Módulo de Gestión de Usuarios"
      onClose={onClose}
      onSubmit={handleSubmit}
      loading={loading}
      error={errors.submit}
      icon={<User size={20} />}
      steps={[
        { title: 'Datos', description: 'Nombre, email, rol, sede' },
        { title: 'Acceso', description: 'Contraseña y estado' },
        { title: 'Permisos', description: 'Configuración de permisos' },
      ]}
    >
      {/* Step 1: Información del Usuario */}
      <div className="space-y-4">
        <div className="border-b border-slate-100 pb-2 flex items-center gap-2">
          <div className="w-1 h-4 bg-blue-600 shrink-0" />
          <h3 className="text-[11px] font-normal text-[#002855] uppercase tracking-wider">Información de Identidad</h3>
          <div className="ml-auto">
            <button
              type="button"
              onClick={() => setShowRoleInfo(!showRoleInfo)}
              className={`p-1.5 rounded-lg border transition-colors ${showRoleInfo
                ? 'bg-blue-50 border-blue-200 text-blue-600'
                : 'bg-gray-50 border-gray-200 text-gray-400 hover:text-blue-600 hover:border-blue-200'
                }`}
              title={showRoleInfo ? "Cerrar información de roles" : "Ver información de roles y accesos"}
            >
              <HelpCircle size={14} />
            </button>
          </div>
        </div>

        {showRoleInfo && (
          <div className="relative mb-2">
            <div className="bg-white rounded-xl shadow-2xl border border-gray-200 p-4 z-50 animate-in fade-in duration-200">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-normal text-blue-900 uppercase tracking-wider">Información de Roles y Accesos</h4>
                <button
                  type="button"
                  onClick={() => setShowRoleInfo(false)}
                  className="p-1 text-gray-400 hover:text-gray-600 rounded"
                >
                  <X size={14} />
                </button>
              </div>

              <div className="space-y-3 max-h-64 overflow-y-auto">
                {availableRoles.map((roleItem) => {
                  const roleInfo = getRoleAccessInfo(roleItem.role);
                  return (
                    <div key={roleItem.role} className="border-b border-gray-100 pb-3 last:border-0">
                      <div className="flex items-center gap-2 mb-2">
                        <span
                          className="w-6 h-6 shrink-0 flex items-center justify-center text-white rounded"
                          style={getRoleSolidStyle(roleItem.color)}
                        >
                          <RoleIcon icon={roleItem.icon} size={14} />
                        </span>
                        <span
                          className={`text-xs font-semibold uppercase px-2 py-0.5 rounded ${getRoleBadgeStyle(roleItem.color).className}`}
                          style={getRoleBadgeStyle(roleItem.color).style}
                        >
                          {roleItem.label}
                        </span>
                      </div>
                      <p className="text-[10px] text-gray-600 mb-2 italic">{roleItem.description || roleInfo.description}</p>
                      <div className="space-y-1">
                        {roleInfo.accesses.map((access, index) => (
                          <p key={index} className="text-[9px] text-gray-700 leading-tight">{access}</p>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <FormField label="Nombre Completo" required error={errors.full_name}>
            <FormInput
              type="text"
              name="full_name"
              value={formData.full_name}
              onChange={handleChange}
              placeholder="Juan Pérez García"
              required
              error={errors.full_name}
              disabled={editUser?.role === 'super_admin'}
            />
            {editUser?.role === 'super_admin' && (
              <p className="text-xs text-amber-600 mt-1">Campo protegido - Super Admin</p>
            )}
          </FormField>

          <FormField label="Nombre de Usuario" error={errors.username}>
            <FormInput
              type="text"
              name="username"
              value={formData.username}
              onChange={(e) => {
                const val = e.target.value.toLowerCase().replace(/\s/g, '_');
                setFormData(prev => ({ ...prev, username: val }));
              }}
              placeholder="ej: juan_perez"
              error={errors.username}
              disabled={editUser?.role === 'super_admin'}
            />
          </FormField>

          <FormField label="Email Corporativo" required error={errors.email}>
            <FormInput
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="juan@corporativo.com"
              required
              error={errors.email}
              disabled={editUser?.role === 'super_admin'}
            />
            {editUser?.role === 'super_admin' && (
              <p className="text-xs text-amber-600 mt-1">Campo protegido - Super Admin</p>
            )}
          </FormField>

          <FormField label="DNI / Documento" error={errors.dni}>
            <FormInput
              type="text"
              name="dni"
              value={formData.dni}
              onChange={handleChange}
              placeholder="12345678"
              error={errors.dni}
              disabled={editUser?.role === 'super_admin'}
            />
            {editUser?.role === 'super_admin' && (
              <p className="text-xs text-amber-600 mt-1">Campo protegido - Super Admin</p>
            )}
          </FormField>

          <FormField label="Teléfono de Contacto" error={errors.phone}>
            <FormInput
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="+51 123 456 789"
              error={errors.phone}
              disabled={editUser?.role === 'super_admin'}
            />
            {editUser?.role === 'super_admin' && (
              <p className="text-xs text-amber-600 mt-1">Campo protegido - Super Admin</p>
            )}
          </FormField>

          <FormField label="Rol Organizacional" required error={errors.role}>
            <FormSelect
              name="role"
              value={formData.role}
              onChange={handleChange}
              required
              error={errors.role}
              disabled={editUser?.role === 'super_admin'}
            >
              <option value="">Seleccionar un rol...</option>
              {availableRoles
                .filter(r => {
                  // Ocultar super_admin si ya existe y no estamos editando un super_admin
                  if (r.role === 'super_admin') {
                    return !hasSuperAdmin && !editUser;
                  }
                  return true;
                })
                .map(r => (
                  <option key={r.role} value={r.role}>
                    {r.label}{r.description ? ` (${r.description.slice(0, 40)})` : ''}
                  </option>
                ))
              }
            </FormSelect>

            {formData.role === 'super_admin' && (
              <div className="mt-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <p className="text-sm text-amber-800 font-medium">
                  Atención: El rol Super Administrador es exclusivo y único.
                  Solo puede existir un usuario con este rol en todo el sistema.
                </p>
              </div>
            )}

            {editUser?.role === 'super_admin' && (
              <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-800 font-medium">
                  Protegido: Este usuario tiene rol Super Administrador.
                  No se puede modificar su rol ni sus datos de identificación.
                </p>
              </div>
            )}

            {errors.role && (
              <p className="text-red-600 text-sm mt-1">{errors.role}</p>
            )}
          </FormField>

          <FormField label="Sede de Operaciones" error={errors.location_id}>
            <FormSelect
              name="location_id"
              value={formData.location_id}
              onChange={handleChange}
              error={errors.location_id}
            >
              <option value="">Gestión General / Todas</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name}
                </option>
              ))}
            </FormSelect>
          </FormField>
        </div>
      </div>

      {/* Step 2: Credenciales y Acceso */}
      <div className="space-y-4">
        <div className="border-b border-slate-100 pb-2 flex items-center gap-2">
          <div className="w-1 h-4 bg-blue-600 shrink-0" />
          <h3 className="text-[11px] font-normal text-[#002855] uppercase tracking-wider">Credenciales y Acceso</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <FormField label="Contraseña" required={!editUser} error={errors.password}>
            <div className="relative">
              <FormInput
                type={showPassword ? 'text' : 'password'}
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder={editUser ? 'Ingresar para cambiar' : 'Mínimo 6 caracteres'}
                required={!editUser}
                error={errors.password}
                className="pr-10"
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {!editUser && !formData.password && (
              <p className="text-blue-600 text-sm mt-1">
                La contraseña debe tener al menos 6 caracteres
              </p>
            )}
            {editUser && (
              <p className="text-blue-600 text-sm mt-1">
                Déjalo en blanco para conservar la contraseña actual
              </p>
            )}
          </FormField>

          {formData.password && (
            <FormField label="Confirmar Contraseña" error={errors.confirmPassword}>
              <FormInput
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setConfirmPassword(e.target.value)}
                placeholder="Confirmar contraseña"
                error={errors.confirmPassword}
              />
            </FormField>
          )}
        </div>

        <div className="border-b border-slate-100 pb-2 flex items-center gap-2">
          <div className="w-1 h-4 bg-blue-600 shrink-0" />
          <h3 className="text-[11px] font-normal text-[#002855] uppercase tracking-wider">Configuración de Cuenta</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <FormField label="Estado del Usuario" required error={errors.status}>
            <FormSelect
              name="status"
              value={formData.status}
              onChange={handleChange}
              required
              error={errors.status}
            >
              <option value="active">Activo</option>
              <option value="inactive">Inactivo</option>
            </FormSelect>
          </FormField>

          <FormField label="Notas y Observaciones" error={errors.notes}>
            <FormTextarea
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              placeholder="Detalles adicionales sobre el perfil o restricciones..."
              rows={3}
              error={errors.notes}
            />
          </FormField>
        </div>
      </div>

      {/* Step 3: Permisos y Acceso a Módulos */}
      <div className="space-y-4">
        <div className="border-b border-slate-100 pb-2 flex items-center gap-2">
          <div className="w-1 h-4 bg-blue-600 shrink-0" />
          <h3 className="text-[11px] font-normal text-[#002855] uppercase tracking-wider">Permisos y Acceso a Módulos</h3>
        </div>

        {formData.role === 'super_admin' ? (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 text-center">
            <p className="text-sm text-blue-800 font-medium">
              El Super Administrador tiene acceso total a todos los módulos del sistema.
            </p>
            <p className="text-xs text-blue-600 mt-2">
              No es posible restringir los permisos de este rol.
            </p>
          </div>
        ) : (
          <>
            {/* Selector de modo de permisos */}
            <div>
              <p className="text-sm text-gray-600 mb-3">
                Elige cómo se asignan los accesos a este usuario:
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handlePermissionsModeChange(false)}
                  disabled={formData.role === 'personalizado'}
                  className={`p-4 rounded-lg border text-left transition-colors ${!customPermissionsMode
                    ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-500/20'
                    : 'border-gray-200 bg-white hover:border-blue-300'
                    } ${formData.role === 'personalizado' ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <RoleIcon icon="lock" size={16} className={!customPermissionsMode ? 'text-blue-600' : 'text-gray-400'} />
                    <span className="text-sm font-medium text-gray-900">Permisos del rol</span>
                  </div>
                  <p className="text-xs text-gray-500">
                    Usa los accesos predefinidos de <strong>{getRoleAccessInfo(formData.role).title}</strong>
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => handlePermissionsModeChange(true)}
                  className={`p-4 rounded-lg border text-left transition-colors ${customPermissionsMode
                    ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-500/20'
                    : 'border-gray-200 bg-white hover:border-blue-300'
                    } cursor-pointer`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <RoleIcon icon="settings" size={16} className={customPermissionsMode ? 'text-blue-600' : 'text-gray-400'} />
                    <span className="text-sm font-medium text-gray-900">Permisos personalizados</span>
                  </div>
                  <p className="text-xs text-gray-500">
                    Selecciona manualmente los módulos a los que tendrá acceso
                  </p>
                </button>
              </div>
            </div>

            {customPermissionsMode ? (
              <>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <p className="text-sm text-gray-600">
                    <span className="font-semibold text-[#002855]">{formData.permissions.length}</span> permisos seleccionados. Los menús pueden expandirse para ver opciones detalladas:
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setAllPermissions(true)}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors"
                    >
                      <CheckSquare size={14} /> Marcar todos
                    </button>
                    <button
                      type="button"
                      onClick={() => setAllPermissions(false)}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-slate-600 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors"
                    >
                      <Square size={14} /> Quitar todos
                    </button>
                  </div>
                </div>

                <div className="space-y-6">
                  {['Principal', 'Operativo', 'Administrativo', 'Sistema'].map((category) => (
                    <div key={category} className="space-y-4">
                      <div className="flex items-center justify-between border-b border-gray-200 pb-2">
                        <h4 className="text-sm font-normal text-gray-900 uppercase tracking-wider">
                          {category}
                        </h4>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setCategoryPermissions(category, true)}
                            className="text-[10px] font-semibold text-emerald-600 hover:text-emerald-800 hover:underline"
                          >
                            Marcar todo
                          </button>
                          <button
                            type="button"
                            onClick={() => setCategoryPermissions(category, false)}
                            className="text-[10px] font-semibold text-slate-500 hover:text-slate-700 hover:underline"
                          >
                            Quitar todo
                          </button>
                        </div>
                      </div>

                      {availablePermissions
                        .filter((permission) => permission.category === category)
                        .map((permission) => (
                          <div key={permission.id} className="bg-gray-50 rounded-lg p-4 space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                {permission.hasSubmenu && (
                                  <button
                                    type="button"
                                    onClick={() => toggleMenu(permission.id)}
                                    className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                                  >
                                    <ChevronRight
                                      size={16}
                                      className={`transition-transform ${expandedMenus.has(permission.id) ? 'rotate-90' : ''}`}
                                    />
                                  </button>
                                )}
                                <span className="font-medium text-gray-900">{permission.label}</span>
                              </div>

                              <div className="flex items-center gap-4">
                                <label className="flex items-center gap-2 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={formData.permissions.includes(`${permission.id}-view`) || hasModuleEditPermission(formData.permissions, permission.id)}
                                    onChange={(e) => handleMenuPermissionToggle(permission.id, 'view', e.target.checked)}
                                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                  />
                                  <span className="text-sm text-gray-700">Ver</span>
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={hasModuleEditPermission(formData.permissions, permission.id)}
                                    onChange={(e) => handleMenuPermissionToggle(permission.id, 'edit', e.target.checked)}
                                    title="Incluye crear, editar y eliminar en este módulo"
                                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                  />
                                  <span className="text-sm text-gray-700">Editar</span>
                                </label>
                              </div>
                            </div>

                            {permission.hasSubmenu && expandedMenus.has(permission.id) && (
                              <div className="ml-6 space-y-2 border-l-2 border-gray-200 pl-4">
                                {permission.submenu?.map((submenu) => (
                                  <div key={submenu.id} className="flex items-center justify-between py-2">
                                    <span className="text-sm text-gray-600">{submenu.label}</span>
                                    <div className="flex items-center gap-4">
                                      <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                          type="checkbox"
                                          checked={formData.permissions.includes(`${submenu.id}-view`)}
                                          onChange={(e) => handleSubmenuPermissionToggle(permission.id, submenu.id, 'view', e.target.checked)}
                                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                        />
                                        <span className="text-xs text-gray-600">Ver</span>
                                      </label>
                                      <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                          type="checkbox"
                                          checked={formData.permissions.includes(`${submenu.id}-edit`)}
                                          onChange={(e) => handleSubmenuPermissionToggle(permission.id, submenu.id, 'edit', e.target.checked)}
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
              </>
            ) : (
              <div className="space-y-4">
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-6">
                  <p className="text-sm text-gray-600 mb-4">
                    Este usuario usará los permisos automáticos del rol <strong>{getRoleAccessInfo(formData.role).title}</strong>.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {currentRoleModuleLabels.length > 0 ? (
                      currentRoleModuleLabels.map((label) => (
                        <span key={label} className="inline-flex items-center px-2.5 py-1 text-[10px] font-semibold text-[#002855] bg-[#002855]/5 border border-[#002855]/15 rounded-full uppercase tracking-wider">
                          {label}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-amber-700 bg-amber-50 border border-amber-200 px-3 py-2">
                        Este rol no tiene accesos asignados. Configúralo en la pestaña "Roles y permisos" o usa permisos personalizados.
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-400 mt-4">
                    Para otorgar un acceso específico por módulos, cambia a "Permisos personalizados".
                  </p>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </MultiStepForm>
  );
}
