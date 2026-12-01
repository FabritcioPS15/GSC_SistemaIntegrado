-- ==============================================================================
-- MIGRACIÓN: Módulo de Stock, Almacenes y Control de Movimientos (Kárdex)
-- ==============================================================================

-- 1. Tabla de Almacenes Físicos vinculados a Sedes
CREATE TABLE IF NOT EXISTS public.warehouses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre TEXT NOT NULL,
    codigo TEXT UNIQUE,
    location_id UUID REFERENCES public.locations(id) ON DELETE SET NULL,
    ubicacion_especifica TEXT,
    responsable TEXT,
    descripcion TEXT,
    activo BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Tabla de Catálogo de Productos, Insumos y Consumibles de Stock
CREATE TABLE IF NOT EXISTS public.stock_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    codigo_interno TEXT NOT NULL UNIQUE,
    nombre TEXT NOT NULL,
    descripcion TEXT,
    categoria TEXT NOT NULL DEFAULT 'Insumos',
    marca TEXT,
    modelo TEXT,
    unidad_medida TEXT NOT NULL DEFAULT 'unidad',
    stock_actual NUMERIC(12,2) NOT NULL DEFAULT 0,
    stock_minimo NUMERIC(12,2) NOT NULL DEFAULT 5,
    warehouse_id UUID REFERENCES public.warehouses(id) ON DELETE SET NULL,
    ubicacion_estante TEXT,
    proveedor TEXT,
    precio_referencial NUMERIC(12,2) DEFAULT 0,
    imagen_url TEXT,
    observaciones TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Tabla de Registro de Movimientos de Stock (Kárdex Físico)
CREATE TABLE IF NOT EXISTS public.stock_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    item_id UUID NOT NULL REFERENCES public.stock_items(id) ON DELETE CASCADE,
    warehouse_id UUID REFERENCES public.warehouses(id) ON DELETE SET NULL,
    movement_type TEXT NOT NULL CHECK (movement_type IN ('entrada', 'salida', 'ajuste', 'transferencia')),
    quantity NUMERIC(12,2) NOT NULL,
    previous_stock NUMERIC(12,2) NOT NULL,
    new_stock NUMERIC(12,2) NOT NULL,
    target_warehouse_id UUID REFERENCES public.warehouses(id) ON DELETE SET NULL,
    performed_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    performed_by_name TEXT,
    motivo TEXT NOT NULL,
    documento_referencia TEXT,
    movement_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Índices para acelerar consultas frecuentes
CREATE INDEX IF NOT EXISTS idx_warehouses_location_id ON public.warehouses (location_id);
CREATE INDEX IF NOT EXISTS idx_stock_items_codigo_interno ON public.stock_items (codigo_interno);
CREATE INDEX IF NOT EXISTS idx_stock_items_categoria ON public.stock_items (categoria);
CREATE INDEX IF NOT EXISTS idx_stock_items_warehouse_id ON public.stock_items (warehouse_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_item_id ON public.stock_movements (item_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_movement_date ON public.stock_movements (movement_date);

-- 5. Triggers para updated_at
DROP TRIGGER IF EXISTS update_warehouses_updated_at ON public.warehouses;
CREATE TRIGGER update_warehouses_updated_at
    BEFORE UPDATE ON public.warehouses
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_stock_items_updated_at ON public.stock_items;
CREATE TRIGGER update_stock_items_updated_at
    BEFORE UPDATE ON public.stock_items
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 6. RLS y políticas
ALTER TABLE public.warehouses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS warehouses_allow_all ON public.warehouses;
CREATE POLICY warehouses_allow_all ON public.warehouses FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS stock_items_allow_all ON public.stock_items;
CREATE POLICY stock_items_allow_all ON public.stock_items FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS stock_movements_allow_all ON public.stock_movements;
CREATE POLICY stock_movements_allow_all ON public.stock_movements FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- 7. Población inicial de almacenes por defecto según locations existentes
INSERT INTO public.warehouses (nombre, codigo, location_id, ubicacion_especifica, descripcion)
SELECT 
    'Almacén ' || l.name,
    'ALM-' || UPPER(SUBSTRING(COALESCE(l.code, l.name), 1, 4)),
    l.id,
    'Área de Almacén General',
    'Almacén central de insumos y consumibles de ' || l.name
FROM public.locations l
WHERE NOT EXISTS (SELECT 1 FROM public.warehouses w WHERE w.location_id = l.id)
ON CONFLICT (codigo) DO NOTHING;
