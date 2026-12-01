-- ==============================================================================
-- MIGRACIÓN: Renovación Integral del Módulo de Activos y Trazabilidad Patrimonial
-- ==============================================================================

-- 1. Ampliación de columnas en public.assets
ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS nombre TEXT;
ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS codigo_patrimonial TEXT;
ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS galeria_imagenes JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS ubicacion_especifica TEXT;
ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS costo_adquisicion NUMERIC(12,2);
ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS estado_operativo TEXT DEFAULT 'disponible' 
    CHECK (estado_operativo IN ('disponible', 'en_uso', 'en_mantenimiento', 'en_almacen', 'de_baja', 'perdido'));
ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS condicion_fisica TEXT DEFAULT 'bueno' 
    CHECK (condicion_fisica IN ('excelente', 'bueno', 'regular', 'dañado', 'irrecuperable'));
ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS responsable_usuario_id UUID REFERENCES public.users(id) ON DELETE SET NULL;
ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS garantia_vencimiento DATE;
ALTER TABLE public.assets ADD COLUMN IF NOT EXISTS qr_code_data TEXT;

-- Sincronizar datos iniciales para consistencia
UPDATE public.assets 
SET codigo_patrimonial = COALESCE(codigo_patrimonial, codigo_unico)
WHERE codigo_patrimonial IS NULL AND codigo_unico IS NOT NULL;

UPDATE public.assets 
SET nombre = COALESCE(nombre, item, descripcion, TRIM(brand || ' ' || COALESCE(model, '')))
WHERE nombre IS NULL;

-- 2. Historial de asignaciones de custodios (public.asset_assignments)
CREATE TABLE IF NOT EXISTS public.asset_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asset_id UUID NOT NULL REFERENCES public.assets(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    assigned_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    location_id UUID REFERENCES public.locations(id) ON DELETE SET NULL,
    area_id UUID REFERENCES public.areas(id) ON DELETE SET NULL,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    returned_at TIMESTAMPTZ,
    returned_to UUID REFERENCES public.users(id) ON DELETE SET NULL,
    acta_url TEXT,
    condicion_entrega TEXT,
    condicion_devolucion TEXT,
    notes TEXT,
    status TEXT NOT NULL DEFAULT 'activa' CHECK (status IN ('activa', 'devuelta', 'transferida')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Historial de transferencias entre sedes y áreas (public.asset_transfers)
CREATE TABLE IF NOT EXISTS public.asset_transfers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asset_id UUID NOT NULL REFERENCES public.assets(id) ON DELETE CASCADE,
    origin_location_id UUID REFERENCES public.locations(id) ON DELETE SET NULL,
    origin_area_id UUID REFERENCES public.areas(id) ON DELETE SET NULL,
    destination_location_id UUID REFERENCES public.locations(id) ON DELETE SET NULL,
    destination_area_id UUID REFERENCES public.areas(id) ON DELETE SET NULL,
    transferred_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    received_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    transfer_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    motivo TEXT NOT NULL,
    guia_remision TEXT,
    acta_transferencia_url TEXT,
    status TEXT NOT NULL DEFAULT 'completada' CHECK (status IN ('solicitada', 'en_transito', 'completada', 'rechazada')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Repositorio de documentación de activos (public.asset_documents)
CREATE TABLE IF NOT EXISTS public.asset_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asset_id UUID NOT NULL REFERENCES public.assets(id) ON DELETE CASCADE,
    tipo_documento TEXT NOT NULL CHECK (tipo_documento IN ('factura', 'garantia', 'manual', 'acta_entrega', 'acta_transferencia', 'informe_tecnico', 'fotografia', 'otro')),
    titulo TEXT NOT NULL,
    archivo_url TEXT NOT NULL,
    archivo_tamano INTEGER,
    archivo_tipo TEXT,
    subido_por UUID REFERENCES public.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Soporte de evidencias en mantenimientos
ALTER TABLE public.maintenance_records ADD COLUMN IF NOT EXISTS evidence_urls JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.maintenance_records ADD COLUMN IF NOT EXISTS incident_severity TEXT;

-- 6. Índices para optimizar búsquedas frecuentes
CREATE INDEX IF NOT EXISTS idx_assets_codigo_patrimonial ON public.assets (codigo_patrimonial);
CREATE INDEX IF NOT EXISTS idx_assets_estado_operativo ON public.assets (estado_operativo);
CREATE INDEX IF NOT EXISTS idx_assets_condicion_fisica ON public.assets (condicion_fisica);
CREATE INDEX IF NOT EXISTS idx_assets_responsable_id ON public.assets (responsable_usuario_id);

CREATE INDEX IF NOT EXISTS idx_asset_assignments_asset_id ON public.asset_assignments (asset_id);
CREATE INDEX IF NOT EXISTS idx_asset_assignments_user_id ON public.asset_assignments (user_id);
CREATE INDEX IF NOT EXISTS idx_asset_transfers_asset_id ON public.asset_transfers (asset_id);
CREATE INDEX IF NOT EXISTS idx_asset_documents_asset_id ON public.asset_documents (asset_id);

-- 7. Triggers para updated_at
DROP TRIGGER IF EXISTS update_asset_assignments_updated_at ON public.asset_assignments;
CREATE TRIGGER update_asset_assignments_updated_at
    BEFORE UPDATE ON public.asset_assignments
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_asset_transfers_updated_at ON public.asset_transfers;
CREATE TRIGGER update_asset_transfers_updated_at
    BEFORE UPDATE ON public.asset_transfers
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_asset_documents_updated_at ON public.asset_documents;
CREATE TRIGGER update_asset_documents_updated_at
    BEFORE UPDATE ON public.asset_documents
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 8. Políticas de Seguridad RLS
ALTER TABLE public.asset_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_transfers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "asset_assignments_allow_all" ON public.asset_assignments;
CREATE POLICY "asset_assignments_allow_all"
    ON public.asset_assignments
    FOR ALL
    TO anon, authenticated
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "asset_transfers_allow_all" ON public.asset_transfers;
CREATE POLICY "asset_transfers_allow_all"
    ON public.asset_transfers
    FOR ALL
    TO anon, authenticated
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "asset_documents_allow_all" ON public.asset_documents;
CREATE POLICY "asset_documents_allow_all"
    ON public.asset_documents
    FOR ALL
    TO anon, authenticated
    USING (true)
    WITH CHECK (true);
