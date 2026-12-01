-- =====================================================================
-- Template Paket + judul paket di transaksi. Jalankan di Supabase SQL Editor.
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.product_packages (
    id             TEXT PRIMARY KEY DEFAULT (gen_random_uuid())::text,
    created_at     TIMESTAMPTZ DEFAULT timezone('utc'::text, now()),
    name           TEXT NOT NULL,
    items          JSONB NOT NULL DEFAULT '[]'::jsonb,
    discount_type  TEXT NOT NULL DEFAULT 'nominal',   -- nominal | percentage
    discount_value NUMERIC NOT NULL DEFAULT 0,
    active         BOOLEAN DEFAULT TRUE,
    store_id       BIGINT NOT NULL REFERENCES public.stores(id)
);
CREATE INDEX IF NOT EXISTS idx_product_packages_store ON public.product_packages(store_id);

ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS package_title TEXT;

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['product_packages'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS allow_all ON public.%I', t);
    EXECUTE format('CREATE POLICY allow_all ON public.%I FOR ALL USING (true) WITH CHECK (true)', t);
  END LOOP;
END $$;

-- Selesai.
