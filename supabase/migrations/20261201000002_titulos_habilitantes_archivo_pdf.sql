-- Títulos habilitantes: adjunto PDF del documento físico
-- 1) Columna para guardar la URL pública del PDF en Storage
ALTER TABLE public.titulos_habilitantes
    ADD COLUMN IF NOT EXISTS archivo_url TEXT;

-- 2) Bucket público para los PDF de títulos habilitantes
INSERT INTO storage.buckets (id, name, public)
VALUES ('titulos-habilitantes', 'titulos-habilitantes', true)
ON CONFLICT (id) DO NOTHING;

-- 3) Políticas de acceso para usuarios autenticados
DROP POLICY IF EXISTS "titulos_pdf_insert" ON storage.objects;
CREATE POLICY "titulos_pdf_insert" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'titulos-habilitantes');

DROP POLICY IF EXISTS "titulos_pdf_update" ON storage.objects;
CREATE POLICY "titulos_pdf_update" ON storage.objects
    FOR UPDATE TO authenticated
    USING (bucket_id = 'titulos-habilitantes');

DROP POLICY IF EXISTS "titulos_pdf_delete" ON storage.objects;
CREATE POLICY "titulos_pdf_delete" ON storage.objects
    FOR DELETE TO authenticated
    USING (bucket_id = 'titulos-habilitantes');
