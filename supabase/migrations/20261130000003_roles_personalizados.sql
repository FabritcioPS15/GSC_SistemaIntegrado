-- ═══════════════════════════════════════════════════════════════════════════
-- ROLES PERSONALIZABLES
-- ═══════════════════════════════════════════════════════════════════════════
-- Permite crear roles desde "Usuarios → Roles y permisos" y personalizar
-- etiqueta, descripción, color e icono de todos los roles (excepto Super Admin).
-- Los permisos de cada rol siguen guardándose en `role_permissions`.
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS public.roles (
    id          TEXT PRIMARY KEY,
    label       TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    color       TEXT NOT NULL DEFAULT 'slate',
    icon        TEXT NOT NULL DEFAULT 'user',
    is_system   BOOLEAN NOT NULL DEFAULT false,
    sort_order  INTEGER NOT NULL DEFAULT 100,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.roles IS
    'Roles disponibles en el sistema, incluidos los creados desde la interfaz.';

-- Roles de fábrica. ON CONFLICT evita sobrescribir cambios guardados por el usuario.
INSERT INTO public.roles (id, label, description, color, icon, is_system, sort_order) VALUES
    ('super_admin', 'Super Admin', 'Control total del sistema. Sus permisos no se pueden restringir.', '#7c3aed', 'crown', true, 10),
    ('gerencia', 'Gerencia', 'Supervisión estratégica y visibilidad de todas las operaciones.', '#4f46e5', 'trending-up', true, 20),
    ('sistemas', 'Sistemas', 'Soporte técnico, servidores, infraestructura y configuración técnica.', '#0d9488', 'lock', true, 30),
    ('supervisores', 'Supervisores', 'Gestión operativa diaria de tickets, cámaras, checklist y flota.', '#2563eb', 'shield', true, 40),
    ('administradores', 'Administradores', 'Gestión administrativa y operativa básica.', '#059669', 'users', true, 50),
    ('area_legal', 'Área Legal', 'Cumplimiento normativo, SUTRAN, MTC y flota vehicular.', '#9333ea', 'scale', true, 60),
    ('area_contable', 'Área Contable', 'Consulta de cámaras, tickets, flota y sedes.', '#d97706', 'calculator', true, 70),
    ('personalizado', 'Personalizado', 'Rol base configurable. Cada usuario puede tener además permisos propios.', '#475569', 'settings', true, 80)
ON CONFLICT (id) DO NOTHING;

-- La columna users.role dejó de estar limitada a los roles de fábrica.
ALTER TABLE public.users DROP CONSTRAINT IF EXISTS check_user_role;
ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_role_check;

ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS roles_allow_all ON public.roles;
CREATE POLICY roles_allow_all ON public.roles
    FOR ALL TO anon, authenticated
    USING (true)
    WITH CHECK (true);

DROP TRIGGER IF EXISTS update_roles_updated_at ON public.roles;
CREATE TRIGGER update_roles_updated_at
    BEFORE UPDATE ON public.roles
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
