-- Títulos habilitantes: adjunto PDF del documento físico
-- 1) Columna para guardar la URL pública del PDF en Storage
ALTER TABLE public.titulos_habilitantes
    ADD COLUMN IF NOT EXISTS archivo_url TEXT;

-- 2) Bucket público para los PDF de títulos habilitantes
INSERT INTO storage.buckets (id, name, public)
VALUES ('titulos-habilitantes', 'titulos-habilitantes', true)
ON CONFLICT (id) DO NOTHING;

-- 3) Políticas de acceso.
-- La app usa la anon key sin sesión de Supabase Auth, por lo que las
-- consultas a Storage corren como rol `anon`: las políticas deben
-- incluir `anon` además de `authenticated`.
DROP POLICY IF EXISTS "titulos_pdf_insert" ON storage.objects;
CREATE POLICY "titulos_pdf_insert" ON storage.objects
    FOR INSERT TO anon, authenticated
    WITH CHECK (bucket_id = 'titulos-habilitantes');

DROP POLICY IF EXISTS "titulos_pdf_update" ON storage.objects;
CREATE POLICY "titulos_pdf_update" ON storage.objects
    FOR UPDATE TO anon, authenticated
    USING (bucket_id = 'titulos-habilitantes')
    WITH CHECK (bucket_id = 'titulos-habilitantes');

DROP POLICY IF EXISTS "titulos_pdf_delete" ON storage.objects;
CREATE POLICY "titulos_pdf_delete" ON storage.objects
    FOR DELETE TO anon, authenticated
    USING (bucket_id = 'titulos-habilitantes');

DROP POLICY IF EXISTS "titulos_pdf_select" ON storage.objects;
CREATE POLICY "titulos_pdf_select" ON storage.objects
    FOR SELECT TO anon, authenticated
    USING (bucket_id = 'titulos-habilitantes');
