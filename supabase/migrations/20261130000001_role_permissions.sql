-- ═══════════════════════════════════════════════════════════════════════════
-- PERMISOS CONFIGURABLES POR ROL
-- ═══════════════════════════════════════════════════════════════════════════
-- Guarda la configuración realizada desde "Usuarios → Roles y permisos".
-- Si un rol no tiene fila aquí, la aplicación usa los valores por defecto
-- definidos en src/compartido/roles.ts.
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS public.role_permissions (
    role        TEXT PRIMARY KEY,
    permissions TEXT[] NOT NULL DEFAULT '{}',
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.role_permissions IS
    'Permisos personalizados por rol configurados desde la interfaz de usuarios.';

ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS role_permissions_allow_all ON public.role_permissions;
CREATE POLICY role_permissions_allow_all ON public.role_permissions
    FOR ALL TO anon, authenticated
    USING (true)
    WITH CHECK (true);

DROP TRIGGER IF EXISTS update_role_permissions_updated_at ON public.role_permissions;
CREATE TRIGGER update_role_permissions_updated_at
    BEFORE UPDATE ON public.role_permissions
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
