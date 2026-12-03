-- =============================================================
-- 0016: Panel de administración super admin
-- =============================================================

-- 1. Tabla super_admins (solo service role puede leer/escribir)
CREATE TABLE IF NOT EXISTS public.super_admins (
  user_id   uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  creado_en timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.super_admins ENABLE ROW LEVEL SECURITY;
-- Sin políticas = solo service role accede

-- 2. Nuevas columnas en locales
ALTER TABLE public.locales
  ADD COLUMN IF NOT EXISTS metodos_pago      text[]  NOT NULL DEFAULT '{efectivo,tarjeta,transferencia}',
  ADD COLUMN IF NOT EXISTS sellos_meta       int     NOT NULL DEFAULT 10,
  ADD COLUMN IF NOT EXISTS premio_descripcion text   NOT NULL DEFAULT 'Bebida gratis',
  ADD COLUMN IF NOT EXISTS numero_cuenta     text,
  ADD COLUMN IF NOT EXISTS nombre_cuenta     text,
  ADD COLUMN IF NOT EXISTS banco             text;

-- 3. Storage buckets (logos, portadas, fotos de productos)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('logos',     'logos',     true, 2097152, '{image/jpeg,image/png,image/webp}'),
  ('portadas',  'portadas',  true, 5242880, '{image/jpeg,image/png,image/webp}'),
  ('productos', 'productos', true, 3145728, '{image/jpeg,image/png,image/webp}')
ON CONFLICT DO NOTHING;

-- 4. Lectura pública de assets (escritura solo vía service role que bypasea RLS)
DROP POLICY IF EXISTS "public_read_assets" ON storage.objects;
CREATE POLICY "public_read_assets" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id IN ('logos', 'portadas', 'productos'));
