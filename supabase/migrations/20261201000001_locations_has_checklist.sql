-- ═══════════════════════════════════════════════════════════════════════════
-- MIGRACIÓN: CONTROL DE CHECKLIST POR SEDE (locations.has_checklist)
-- ═══════════════════════════════════════════════════════════════════════════
-- Permite decidir qué sedes cuentan con checklist habilitado y cuáles no,
-- evitando que toda sede registrada aparezca automáticamente en Checklist.
-- ═══════════════════════════════════════════════════════════════════════════

ALTER TABLE public.locations
    ADD COLUMN IF NOT EXISTS has_checklist BOOLEAN NOT NULL DEFAULT true;

COMMENT ON COLUMN public.locations.has_checklist IS
    'Indica si la sede tiene checklist habilitado y debe mostrarse en el módulo de Checklist.';
