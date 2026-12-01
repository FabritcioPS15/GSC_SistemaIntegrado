-- ═══════════════════════════════════════════════════════════════════════════
-- MIGRACIÓN: ROLES PERSONALIZADOS Y COLORES
-- ═══════════════════════════════════════════════════════════════════════════
-- Permite crear roles dinámicos, personalizar sus colores, descripciones
-- y permisos desde el apartado de Configuración.
-- ═══════════════════════════════════════════════════════════════════════════

-- Asegurar existencia de la tabla role_permissions
CREATE TABLE IF NOT EXISTS public.role_permissions (
    role        TEXT PRIMARY KEY,
    permissions TEXT[] NOT NULL DEFAULT '{}',
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Agregar columnas para personalización de roles si no existen
ALTER TABLE public.role_permissions 
    ADD COLUMN IF NOT EXISTS label TEXT,
    ADD COLUMN IF NOT EXISTS description TEXT,
    ADD COLUMN IF NOT EXISTS color TEXT DEFAULT '#64748b',
    ADD COLUMN IF NOT EXISTS icon TEXT DEFAULT 'User',
    ADD COLUMN IF NOT EXISTS is_custom BOOLEAN DEFAULT false,
    ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();

-- NOTA: no se insertan filas para los roles estándar. Una fila en
-- `role_permissions` significa "configuración explícita de permisos" y dejaría
-- esos roles sin accesos. Los metadatos (nombre, color, descripción) se guardan
-- en la tabla `public.roles` (ver migración 20261130000003).

COMMENT ON COLUMN public.role_permissions.color IS 'Color hexadecimal o identificador de color para el badge del rol.';
COMMENT ON COLUMN public.role_permissions.label IS 'Nombre legible del rol mostrado en la interfaz.';
COMMENT ON COLUMN public.role_permissions.is_custom IS 'True si el rol fue creado por un administrador en Configuración.';
