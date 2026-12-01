import { createContext, useContext, useState, useEffect, useCallback, ReactNode, useRef } from 'react';

import { supabase } from '../../compartido/servicios/supabase';
import { logSystemAudit, setCurrentAuditActor } from '../../compartido/servicios/auditoriaSistema';
import { ROLE_PERMISSIONS } from '../../compartido/roles';
import { hasGranularSubmenus, stripPermissionAction } from '../../compartido/permisos';

type User = {
  id: string;
  full_name: string;
  email: string;
  username?: string;
  password?: string;
  role: string;
  location_id?: string;
  phone?: string;
  status: 'active' | 'inactive';
  notes?: string;
  permissions?: string[];
  avatar_url?: string;
  created_at: string;
  updated_at: string;
};

type AuthContextType = {
  user: User | null;
  login: (user: User, remember?: boolean) => void;
  logout: () => void;
  loading: boolean;
  hasPermission: (permission: string) => boolean;
  canEdit: (moduleId?: string) => boolean;
  /** Configuración guardada en `role_permissions` (solo roles personalizados). */
  rolePermissions: Record<string, string[]>;
  /** Permisos efectivos de un rol: override guardado o valores por defecto. */
  getRolePermissions: (role: string) => string[];
  /** Vuelve a leer la configuración de permisos por rol desde la base de datos. */
  refreshRolePermissions: () => Promise<void>;
  needsPasswordSetup: boolean;
  updateProfile: (updates: { full_name?: string; avatar_url?: string }) => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

type AuthProviderProps = {
  children: ReactNode;
};

export function AuthProvider({ children }: AuthProviderProps) {
  const mountedRef = useRef(true);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [needsPasswordSetup, setNeedsPasswordSetup] = useState(false);
  const [rolePermissions, setRolePermissions] = useState<Record<string, string[]>>({});

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  /**
   * Lee los permisos personalizados por rol. Si la tabla aún no existe, la
   * aplicación sigue funcionando con los valores por defecto de roles.ts.
   */
  const refreshRolePermissions = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('role_permissions')
        .select('role, permissions');

      if (error) throw error;

      const overrides: Record<string, string[]> = {};
      (data ?? []).forEach((row: { role: string; permissions: string[] | null }) => {
        overrides[row.role] = Array.isArray(row.permissions) ? row.permissions : [];
      });

      if (mountedRef.current) setRolePermissions(overrides);
    } catch (error) {
      console.warn('No se pudieron cargar los permisos por rol:', error);
    }
  }, []);

  useEffect(() => {
    // Verificar si hay una sesión activa al cargar la app
    checkSession();
    refreshRolePermissions();
  }, [refreshRolePermissions]);

  // Mantener los permisos por rol sincronizados cuando otro administrador los edita.
  useEffect(() => {
    const channel = supabase
      .channel('role-permissions-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'role_permissions' },
        () => {
          refreshRolePermissions();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [refreshRolePermissions]);

  // Sincronizar actor actual para la bitácora de auditoría y localStorage
  useEffect(() => {
    setCurrentAuditActor(user);
    if (user) {
      const saved = localStorage.getItem('auth_user');
      if (saved) {
        localStorage.setItem('auth_user', JSON.stringify(user));
      }
    }
  }, [user]);

  // Subscribe to realtime changes for the current user
  useEffect(() => {
    if (!user?.id) return;

    const userSubscription = supabase
      .channel(`user-${user.id}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'users',
        filter: `id=eq.${user.id}`
      }, async () => {
        // Fetch the complete updated user data
        const { data: updatedUser } = await supabase
          .from('users')
          .select('*')
          .eq('id', user.id)
          .single();

        if (updatedUser && mountedRef.current) {
          setUser(updatedUser as User);
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(userSubscription);
    };
  }, [user?.id]);

  const checkSession = async () => {
    try {
      // 1. Verificar si hay usuario en localStorage
      const savedUser = localStorage.getItem('auth_user');

      if (savedUser) {
        const parsedUser = JSON.parse(savedUser);

        // Refrescar datos desde la DB para asegurar que tenemos location_id y permisos actualizados
        const { data: freshUser } = await supabase
          .from('users')
          .select('*')
          .eq('id', parsedUser.id)
          .single();

        if (freshUser && mountedRef.current) {
          setUser(freshUser as User);
          localStorage.setItem('auth_user', JSON.stringify(freshUser));
        } else if (mountedRef.current) {
          setUser(parsedUser);
        }
      }

      // 2. Verificar si hay usuarios sin contraseñas configuradas (lógica original)
      const { data: usersData } = await supabase
        .from('users')
        .select('id, password')
        .eq('status', 'active');

      if (usersData && usersData.length > 0 && mountedRef.current) {
        const hasPasswordUsers = usersData.some(user => user.password && user.password.trim() !== '');
        if (!hasPasswordUsers) {
          setNeedsPasswordSetup(true);
        }
      }
    } catch (error) {
      console.error('Error checking session:', error);
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  };

  const login = async (userData: User, remember: boolean = false) => {
    if (mountedRef.current) {
      setCurrentAuditActor(userData);
      setUser(userData);
      if (remember) {
        localStorage.setItem('auth_user', JSON.stringify(userData));
      } else {
        localStorage.removeItem('auth_user');
      }
      void logSystemAudit({
        action: 'LOGIN',
        entity_type: 'auth',
        entity_id: userData.id,
        details: {
          summary: `Inicio de sesión: ${userData.full_name || userData.email}`,
          remember,
        },
        actor: userData,
      });
    }
  };

  const logout = () => {
    if (user) {
      void logSystemAudit({
        action: 'LOGOUT',
        entity_type: 'auth',
        entity_id: user.id,
        details: {
          summary: `Cierre de sesión: ${user.full_name || user.email}`,
        },
        actor: user,
      });
    }
    if (mountedRef.current) {
      setCurrentAuditActor(null);
      setUser(null);
      localStorage.removeItem('auth_user');
    }
  };

  /**
   * Permisos efectivos de un rol:
   * - super_admin: acceso absoluto.
   * - Si existe una configuración guardada en `role_permissions`, se usa.
   * - El rol personalizado sin configuración no tiene permisos por defecto.
   * - El resto usa los valores por defecto de roles.ts.
   */
  const getRolePermissions = useCallback((role: string): string[] => {
    if (role === 'super_admin') return ['*'];
    const override = rolePermissions[role];
    if (Array.isArray(override)) return override;
    if (role === 'personalizado') return [];
    return ROLE_PERMISSIONS[role] || [];
  }, [rolePermissions]);

  /**
   * Permisos efectivos del usuario y si deben interpretarse en modo granular.
   * El modo granular aplica cuando el usuario tiene permisos propios o cuando
   * el rol fue configurado explícitamente en el editor de roles.
   */
  const getEffectivePermissionInfo = (): { permissions: string[]; granular: boolean } => {
    if (!user) return { permissions: [], granular: false };
    if (user.role === 'super_admin') return { permissions: ['*'], granular: false };

    if (Array.isArray(user.permissions) && user.permissions.length > 0) {
      return { permissions: user.permissions, granular: true };
    }

    const roleOverride = rolePermissions[user.role];
    if (Array.isArray(roleOverride)) {
      return { permissions: roleOverride, granular: true };
    }

    return { permissions: getRolePermissions(user.role), granular: false };
  };

  const getEffectivePermissions = (): string[] => getEffectivePermissionInfo().permissions;

  const WRITE_SUFFIXES = ['-edit', '-create', '-delete', '-export'];

  /**
   * Verifica si el usuario puede acceder a un permiso concreto.
   *
   * Reglas:
   * - Coincidencia exacta ('inventory-edit').
   * - Variante de acción del mismo elemento ('inventory' → 'inventory-view/edit').
   * - Cualquier permiso de un módulo da acceso al "hub" de ese módulo
   *   ('inventory-tecnologia-view' → 'inventory').
   * - El permiso del módulo padre otorga acceso amplio a sus sub-módulos
   *   ('inventory-view' → 'inventory-tecnologia'). En modo granular (permisos
   *   por usuario o rol configurado) solo se concede lo marcado explícitamente.
   */
  const hasPermission = (permission: string): boolean => {
    if (!user) return false;

    // Super Administrador tiene acceso absoluto a todo
    if (user.role === 'super_admin') return true;

    const { permissions: perms, granular } = getEffectivePermissionInfo();
    if (perms.length === 0) return false;
    if (perms.includes('*')) return true;

    // 1) Coincidencia exacta o variante de acción ('inventory' → 'inventory-view')
    if (perms.includes(permission)) return true;
    if (perms.includes(`${permission}-view`) || perms.includes(`${permission}-edit`)) return true;

    // 2) Acceso al hub del módulo cuando se posee cualquier permiso interno
    if (perms.some(p => p.startsWith(`${permission}-`))) return true;

    // 3) El permiso del módulo padre incluye sus sub-módulos, salvo que haya
    //    opciones internas explícitas y el usuario esté en modo granular.
    return perms.some(p => {
      const base = stripPermissionAction(p);
      if (base === p || !permission.startsWith(`${base}-`)) return false;

      if (granular && hasGranularSubmenus(base, perms)) return false;

      return true;
    });
  };

  /**
   * Indica si el usuario puede crear/editar/eliminar.
   * Si se pasa `moduleId`, valida el permiso de escritura de ese módulo
   * (ej: 'users', 'inventory'). Si se omite, basta con que tenga algún
   * permiso de escritura, de modo que los roles y permisos personalizados
   * funcionen igual que antes.
   */
  const canEdit = (moduleId?: string): boolean => {
    if (!user) return false;

    // Super Admin siempre puede editar
    if (user.role === 'super_admin') return true;

    const perms = getEffectivePermissions();
    if (perms.includes('*')) return true;

    if (moduleId) {
      // Cualquier permiso de escritura del módulo (incluidos sus sub-módulos).
      return perms.some(
        p => p.startsWith(`${moduleId}-`) && WRITE_SUFFIXES.some(suffix => p.endsWith(suffix))
      );
    }

    return perms.some(p => WRITE_SUFFIXES.some(suffix => p.endsWith(suffix)));
  };

  const updateProfile = async (updates: { full_name?: string; avatar_url?: string }) => {
    if (!user) return;

    const { error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', user.id);

    if (error) throw error;

    // El estado se actualizará automáticamente vía Realtime subscription
  };

  const value = {
    user,
    login,
    logout,
    loading,
    hasPermission,
    canEdit,
    rolePermissions,
    getRolePermissions,
    refreshRolePermissions,
    needsPasswordSetup,
    updateProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
