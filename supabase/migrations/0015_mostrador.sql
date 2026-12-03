-- =============================================================
-- 0015: Soporte para mostrador (para llevar)
-- =============================================================

-- 1. Columna tipo en mesas
ALTER TABLE public.mesas
  ADD COLUMN IF NOT EXISTS tipo text NOT NULL DEFAULT 'mesa';

ALTER TABLE public.mesas
  DROP CONSTRAINT IF EXISTS mesas_tipo_check;
ALTER TABLE public.mesas
  ADD CONSTRAINT mesas_tipo_check CHECK (tipo IN ('mesa', 'mostrador'));

-- 2. url_token: token legible guardado para mostrar en QR del admin
ALTER TABLE public.mesas
  ADD COLUMN IF NOT EXISTS url_token text;

-- 3. Permitir numero = 0 exclusivamente para mostrador
ALTER TABLE public.mesas DROP CONSTRAINT IF EXISTS mesas_numero_check;
ALTER TABLE public.mesas ADD CONSTRAINT mesas_numero_check
  CHECK ((tipo = 'mostrador' AND numero = 0) OR (tipo = 'mesa' AND numero > 0));

-- Solo un mostrador por local
DROP INDEX IF EXISTS public.mesas_one_mostrador_per_local;
CREATE UNIQUE INDEX mesas_one_mostrador_per_local
  ON public.mesas (local_id) WHERE tipo = 'mostrador';

-- Backfill url_token para mesas de demo existentes
UPDATE public.mesas
SET url_token = 'demo-mesa-' || numero::text
WHERE url_token IS NULL AND tipo = 'mesa';

-- 4. Extender canal de pedidos
ALTER TABLE public.pedidos DROP CONSTRAINT IF EXISTS pedidos_canal_check;
ALTER TABLE public.pedidos ADD CONSTRAINT pedidos_canal_check
  CHECK (canal IN ('mesa', 'mesero', 'domicilio', 'mostrador'));

-- 5. unirse_mesa ahora devuelve mesa_tipo y fuerza paga_antes en mostrador
CREATE OR REPLACE FUNCTION public.unirse_mesa(
  p_local_slug  text,
  p_mesa_token  text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_token_hash  text;
  v_local_id    uuid;
  v_mesa_id     uuid;
  v_mesa_numero int;
  v_mesa_tipo   text;
  v_local_modo  text;
  v_sesion_id   uuid;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'no_autenticado' USING ERRCODE = 'P0001';
  END IF;

  v_token_hash := encode(sha256(p_mesa_token::bytea), 'hex');

  SELECT l.id, l.modo_cobro, m.id, m.numero, m.tipo
  INTO v_local_id, v_local_modo, v_mesa_id, v_mesa_numero, v_mesa_tipo
  FROM public.mesas m
  JOIN public.locales l ON l.id = m.local_id
  WHERE m.token_hash = v_token_hash
    AND l.slug = p_local_slug
    AND m.activa = true
    AND l.abierto = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'mesa_no_encontrada' USING ERRCODE = 'P0001';
  END IF;

  SELECT id INTO v_sesion_id FROM public.sesiones_mesa
  WHERE mesa_id = v_mesa_id AND estado = 'abierta'
  ORDER BY creado_en DESC
  LIMIT 1;

  IF v_sesion_id IS NULL THEN
    INSERT INTO public.sesiones_mesa (mesa_id, estado)
    VALUES (v_mesa_id, 'abierta')
    RETURNING id INTO v_sesion_id;
  END IF;

  INSERT INTO public.participantes (sesion_id, user_id)
  VALUES (v_sesion_id, (SELECT auth.uid()))
  ON CONFLICT (sesion_id, user_id) DO NOTHING;

  RETURN jsonb_build_object(
    'sesion_id',   v_sesion_id,
    'mesa_numero', v_mesa_numero,
    'mesa_tipo',   v_mesa_tipo,
    'local_id',    v_local_id,
    'modo_cobro',  CASE WHEN v_mesa_tipo = 'mostrador' THEN 'paga_antes' ELSE v_local_modo END
  );
END;
$$;
REVOKE EXECUTE ON FUNCTION public.unirse_mesa FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.unirse_mesa TO authenticated;
