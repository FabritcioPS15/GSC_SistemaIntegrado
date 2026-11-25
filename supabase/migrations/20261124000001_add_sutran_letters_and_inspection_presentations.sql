CREATE TABLE IF NOT EXISTS public.sutran_letters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    letter_number TEXT NOT NULL UNIQUE,
    issue_date DATE NOT NULL,
    subject TEXT NOT NULL,
    recipient TEXT,
    content TEXT NOT NULL,
    created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.sutran_inspection_presentations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    visit_id UUID NOT NULL REFERENCES public.sutran_visits(id) ON DELETE RESTRICT,
    letter_id UUID REFERENCES public.sutran_letters(id) ON DELETE SET NULL,
    presentation_date DATE NOT NULL,
    description TEXT NOT NULL,
    notes TEXT,
    created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sutran_letters_issue_date
    ON public.sutran_letters (issue_date DESC);

CREATE INDEX IF NOT EXISTS idx_sutran_inspection_presentations_visit_id
    ON public.sutran_inspection_presentations (visit_id);

CREATE INDEX IF NOT EXISTS idx_sutran_inspection_presentations_letter_id
    ON public.sutran_inspection_presentations (letter_id);

CREATE INDEX IF NOT EXISTS idx_sutran_inspection_presentations_date
    ON public.sutran_inspection_presentations (presentation_date DESC);

DROP TRIGGER IF EXISTS update_sutran_letters_updated_at ON public.sutran_letters;
CREATE TRIGGER update_sutran_letters_updated_at
    BEFORE UPDATE ON public.sutran_letters
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_sutran_inspection_presentations_updated_at ON public.sutran_inspection_presentations;
CREATE TRIGGER update_sutran_inspection_presentations_updated_at
    BEFORE UPDATE ON public.sutran_inspection_presentations
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.sutran_letters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sutran_inspection_presentations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "sutran_letters_allow_all" ON public.sutran_letters;
CREATE POLICY "sutran_letters_allow_all"
    ON public.sutran_letters
    FOR ALL
    TO anon, authenticated
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "sutran_inspection_presentations_allow_all" ON public.sutran_inspection_presentations;
CREATE POLICY "sutran_inspection_presentations_allow_all"
    ON public.sutran_inspection_presentations
    FOR ALL
    TO anon, authenticated
    USING (true)
    WITH CHECK (true);

GRANT SELECT, INSERT, UPDATE, DELETE
    ON TABLE public.sutran_letters
    TO anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
    ON TABLE public.sutran_inspection_presentations
    TO anon, authenticated;
