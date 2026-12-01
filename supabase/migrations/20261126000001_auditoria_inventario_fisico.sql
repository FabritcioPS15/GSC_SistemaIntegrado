-- ==============================================================================
-- MIGRACIÓN: Campañas de Inventario Físico y Conciliación Patrimonial por Sede
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.inventory_audits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    codigo TEXT NOT NULL UNIQUE,
    titulo TEXT NOT NULL,
    location_id UUID REFERENCES public.locations(id) ON DELETE SET NULL,
    responsable_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    responsable_nombre TEXT,
    estado TEXT NOT NULL DEFAULT 'en_progreso' CHECK (estado IN ('planificada', 'en_progreso', 'finalizada', 'cancelada')),
    total_esperados INTEGER DEFAULT 0,
    total_encontrados INTEGER DEFAULT 0,
    total_no_encontrados INTEGER DEFAULT 0,
    total_diferencias INTEGER DEFAULT 0,
    total_sobrantes INTEGER DEFAULT 0,
    fecha_inicio TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    fecha_cierre TIMESTAMPTZ,
    observaciones TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.inventory_audit_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    audit_id UUID NOT NULL REFERENCES public.inventory_audits(id) ON DELETE CASCADE,
    asset_id UUID REFERENCES public.assets(id) ON DELETE SET NULL,
    codigo_escaneado TEXT NOT NULL,
    estado_hallazgo TEXT NOT NULL DEFAULT 'conforme' CHECK (estado_hallazgo IN ('conforme', 'diferencia_ubicacion', 'diferencia_responsable', 'no_encontrado', 'sobrante_no_registrado')),
    condicion_verificada TEXT,
    sede_esperada_id UUID REFERENCES public.locations(id) ON DELETE SET NULL,
    sede_encontrada_id UUID REFERENCES public.locations(id) ON DELETE SET NULL,
    responsable_esperado TEXT,
    responsable_encontrado TEXT,
    observaciones TEXT,
    foto_evidencia_url TEXT,
    escaneado_por UUID REFERENCES public.users(id) ON DELETE SET NULL,
    escaneado_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices de consulta rápida
CREATE INDEX IF NOT EXISTS idx_inventory_audits_location_id ON public.inventory_audits (location_id);
CREATE INDEX IF NOT EXISTS idx_inventory_audits_estado ON public.inventory_audits (estado);
CREATE INDEX IF NOT EXISTS idx_inventory_audit_items_audit_id ON public.inventory_audit_items (audit_id);
CREATE INDEX IF NOT EXISTS idx_inventory_audit_items_asset_id ON public.inventory_audit_items (asset_id);
CREATE INDEX IF NOT EXISTS idx_inventory_audit_items_codigo ON public.inventory_audit_items (codigo_escaneado);

-- Triggers para updated_at
DROP TRIGGER IF EXISTS update_inventory_audits_updated_at ON public.inventory_audits;
CREATE TRIGGER update_inventory_audits_updated_at
    BEFORE UPDATE ON public.inventory_audits
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Políticas de Seguridad RLS
ALTER TABLE public.inventory_audits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_audit_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "inventory_audits_allow_all" ON public.inventory_audits;
CREATE POLICY "inventory_audits_allow_all"
    ON public.inventory_audits
    FOR ALL
    TO anon, authenticated
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "inventory_audit_items_allow_all" ON public.inventory_audit_items;
CREATE POLICY "inventory_audit_items_allow_all"
    ON public.inventory_audit_items
    FOR ALL
    TO anon, authenticated
    USING (true)
    WITH CHECK (true);
