import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { supabase } from '../../compartido/servicios/supabase';
import {
  DEFAULT_ROLES,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  type RoleDefinition,
} from '../../compartido/roles';

type RolesContextType = {
  /** Roles disponibles (predefinidos + creados), ordenados. */
  roles: RoleDefinition[];
  loading: boolean;
  /** Indica si la tabla `roles` existe y pudo consultarse. */
  tableReady: boolean;
  refreshRoles: () => Promise<void>;
  getRoleDefinition: (role: string) => RoleDefinition;
  getRoleLabel: (role: string) => string;
  getRoleDescription: (role: string) => string;
  getRoleColor: (role: string) => string;
  getRoleIcon: (role: string) => string;
};

const RolesContext = createContext<RolesContextType | undefined>(undefined);

export function useRoles() {
  const context = useContext(RolesContext);
  if (context === undefined) {
    throw new Error('useRoles must be used within a RolesProvider');
  }
  return context;
}

type RolesProviderProps = {
  children: ReactNode;
};

function mapRole(row: any): RoleDefinition {
  return {
    id: String(row.id),
    label: String(row.label ?? row.id),
    description: String(row.description ?? ''),
    color: String(row.color ?? 'slate'),
    icon: String(row.icon ?? 'user'),
    isSystem: Boolean(row.is_system),
    sortOrder: Number(row.sort_order ?? 999),
  };
}

export function RolesProvider({ children }: RolesProviderProps) {
  const mountedRef = useRef(true);
  const [roles, setRoles] = useState<RoleDefinition[]>(DEFAULT_ROLES);
  const [loading, setLoading] = useState(true);
  const [tableReady, setTableReady] = useState(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  /**
   * Carga los roles desde la tabla `roles`. Si la migración aún no se aplicó,
   * la aplicación sigue funcionando con los roles de fábrica.
   */
  const refreshRoles = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('roles')
        .select('id, label, description, color, icon, is_system, sort_order')
        .order('sort_order', { ascending: true })
        .order('label', { ascending: true });

      if (error) throw error;

      const loaded = (data ?? []).map(mapRole);
      const knownIds = new Set(loaded.map(role => role.id));
      const merged = [
        ...loaded,
        ...DEFAULT_ROLES.filter(role => !knownIds.has(role.id)),
      ];

      if (mountedRef.current) {
        setRoles(merged);
        setTableReady(true);
      }
    } catch (error) {
      console.warn('No se pudieron cargar los roles personalizados:', error);
      if (mountedRef.current) {
        setRoles(DEFAULT_ROLES);
        setTableReady(false);
      }
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshRoles();
  }, [refreshRoles]);

  useEffect(() => {
    const channel = supabase
      .channel('roles-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'roles' },
        () => {
          refreshRoles();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [refreshRoles]);

  const getRoleDefinition = useCallback((role: string): RoleDefinition => {
    const found = roles.find(item => item.id === role);
    if (found) return found;

    const fallback = DEFAULT_ROLES.find(item => item.id === role);
    if (fallback) return fallback;

    return {
      id: role,
      label: ROLE_LABELS[role] ?? role,
      description: ROLE_DESCRIPTIONS[role] ?? '',
      color: 'slate',
      icon: 'user',
      isSystem: false,
      sortOrder: 999,
    };
  }, [roles]);

  const getRoleLabel = useCallback(
    (role: string) => getRoleDefinition(role).label,
    [getRoleDefinition]
  );
  const getRoleDescription = useCallback(
    (role: string) => getRoleDefinition(role).description,
    [getRoleDefinition]
  );
  const getRoleColor = useCallback(
    (role: string) => getRoleDefinition(role).color,
    [getRoleDefinition]
  );
  const getRoleIcon = useCallback(
    (role: string) => getRoleDefinition(role).icon,
    [getRoleDefinition]
  );

  const value: RolesContextType = {
    roles,
    loading,
    tableReady,
    refreshRoles,
    getRoleDefinition,
    getRoleLabel,
    getRoleDescription,
    getRoleColor,
    getRoleIcon,
  };

  return <RolesContext.Provider value={value}>{children}</RolesContext.Provider>;
}
