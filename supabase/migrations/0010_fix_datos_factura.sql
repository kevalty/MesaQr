-- Cambios aplicados manualmente en Supabase el 2026-11-27.
-- Idempotente: el ALTER FUNCTION se puede re-ejecutar; la constraint se crea solo si no existe.

-- 1. Fijar search_path para evitar inyección de esquema
ALTER FUNCTION public.guardar_datos_factura(uuid, text, text, text, text, text)
  SET search_path = public, extensions;

-- 2. Unique constraint requerido por ON CONFLICT (pago_id) en la función
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'datos_factura_pago_id_key'
  ) THEN
    ALTER TABLE public.datos_factura ADD CONSTRAINT datos_factura_pago_id_key UNIQUE (pago_id);
  END IF;
END $$;
