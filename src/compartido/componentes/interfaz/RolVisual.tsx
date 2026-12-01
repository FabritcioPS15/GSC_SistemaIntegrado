import type { CSSProperties } from 'react';
import {
  BarChart3,
  Briefcase,
  Building2,
  Calculator,
  Camera,
  ClipboardList,
  Crown,
  Database,
  Eye,
  Folder,
  Headset,
  KeyRound,
  Lock,
  Scale,
  Settings,
  Shield,
  Star,
  TrendingUp,
  Truck,
  User,
  Users,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { PRESET_ROLE_COLORS, getRoleColorHex } from '../../roles';

/**
 * Colores disponibles para personalizar roles. Se guardan como HEX en la base
 * de datos para permitir también colores arbitrarios.
 */
export const ROLE_COLOR_OPTIONS = PRESET_ROLE_COLORS.map(color => ({
  key: color.hex,
  label: color.label,
  badge: color.badge,
  solid: color.hex,
}));

const ICON_MAP: Record<string, LucideIcon> = {
  crown: Crown,
  'trending-up': TrendingUp,
  lock: Lock,
  shield: Shield,
  users: Users,
  settings: Settings,
  scale: Scale,
  calculator: Calculator,
  user: User,
  briefcase: Briefcase,
  headset: Headset,
  wrench: Wrench,
  folder: Folder,
  star: Star,
  eye: Eye,
  database: Database,
  truck: Truck,
  camera: Camera,
  clipboard: ClipboardList,
  building: Building2,
  key: KeyRound,
  chart: BarChart3,
};

export const ROLE_ICON_OPTIONS = [
  { key: 'crown', label: 'Corona', icon: Crown },
  { key: 'trending-up', label: 'Crecimiento', icon: TrendingUp },
  { key: 'lock', label: 'Candado', icon: Lock },
  { key: 'shield', label: 'Escudo', icon: Shield },
  { key: 'users', label: 'Usuarios', icon: Users },
  { key: 'settings', label: 'Configuración', icon: Settings },
  { key: 'scale', label: 'Legal', icon: Scale },
  { key: 'calculator', label: 'Contabilidad', icon: Calculator },
  { key: 'user', label: 'Persona', icon: User },
  { key: 'briefcase', label: 'Negocio', icon: Briefcase },
  { key: 'headset', label: 'Soporte', icon: Headset },
  { key: 'wrench', label: 'Mantenimiento', icon: Wrench },
  { key: 'folder', label: 'Carpeta', icon: Folder },
  { key: 'star', label: 'Estrella', icon: Star },
  { key: 'eye', label: 'Lectura', icon: Eye },
  { key: 'database', label: 'Datos', icon: Database },
  { key: 'truck', label: 'Flota', icon: Truck },
  { key: 'camera', label: 'Cámaras', icon: Camera },
  { key: 'clipboard', label: 'Listas', icon: ClipboardList },
  { key: 'building', label: 'Sedes', icon: Building2 },
  { key: 'key', label: 'Accesos', icon: KeyRound },
  { key: 'chart', label: 'Reportes', icon: BarChart3 },
] as const;

/** Estilo del badge, compatible con colores HEX y con claves antiguas. */
export function getRoleBadgeStyle(color?: string): { className: string; style: CSSProperties } {
  const hex = getRoleColorHex(color);
  const preset = PRESET_ROLE_COLORS.find(option => option.hex.toLowerCase() === hex.toLowerCase());
  if (preset) return { className: preset.badge, style: {} };

  return {
    className: 'border',
    style: {
      backgroundColor: `${hex}15`,
      color: hex,
      borderColor: `${hex}40`,
    },
  };
}

/** Estilo del bloque sólido que contiene el icono del rol. */
export function getRoleSolidStyle(color?: string): CSSProperties {
  return { backgroundColor: getRoleColorHex(color) };
}

type RoleIconProps = {
  icon?: string;
  size?: number;
  className?: string;
};

/** Icono configurado para un rol (con fallback seguro). */
export function RoleIcon({ icon = 'user', size = 16, className = '' }: RoleIconProps) {
  const IconComponent = ICON_MAP[icon] ?? User;
  return <IconComponent size={size} className={className} />;
}
