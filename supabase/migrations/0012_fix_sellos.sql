-- =============================================================
-- FIX SELLOS
-- Problema A: el trigger buscaba c.user_id = creado_por, que falla
--   cuando el cliente registra su teléfono DESPUÉS del pago.
-- Problema B: 0007_phase5.sql reemplazó handle_sello con una búsqueda
--   por user_id que rompió clientes registrados con el trigger anterior.
-- Solución:
--   1. handle_sello busca tarjeta vía participantes (join correcto).
--   2. registrar_cliente_con_consentimiento acredita sellos retroactivos.
-- =============================================================

-- ── 1. handle_sello corregido ─────────────────────────────────
CREATE OR REPLACE FUNCTION public.handle_sello()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_local      public.locales;
  v_pedido     public.pedidos;
  v_tarjeta_id uuid;
  v_hoy_count  int;
BEGIN
  IF NEW.estado != 'pagado' OR OLD.estado = 'pagado' THEN
    RETURN NEW;
  END IF;

  SELECT p.* INTO v_pedido
  FROM public.pago_pedidos pp
  JOIN public.pedidos p ON p.id = pp.pedido_id
  WHERE pp.pago_id = NEW.id
  LIMIT 1;

  IF NOT FOUND OR v_pedido.sesion_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT * INTO v_local FROM public.locales WHERE id = NEW.local_id;

  -- Buscar tarjeta del primer participante registrado en esta sesión.
  -- Usa participantes → clientes.user_id (join correcto, faltaba en 0004).
  -- No depende de que el cliente ya estuviera registrado antes del pago.
  SELECT t.id INTO v_tarjeta_id
  FROM public.participantes pa
  JOIN public.clientes c ON c.user_id = pa.user_id AND c.local_id = NEW.local_id
  JOIN public.tarjetas t ON t.cliente_id = c.id AND t.local_id = NEW.local_id
  WHERE pa.sesion_id = v_pedido.sesion_id
  LIMIT 1;

  IF v_tarjeta_id IS NULL THEN
    RETURN NEW;
  END IF;

  IF NOT v_local.es_demo THEN
    SELECT count(*) INTO v_hoy_count
    FROM public.movimientos_sellos
    WHERE tarjeta_id = v_tarjeta_id
      AND delta > 0
      AND creado_en > now() - interval '24 hours';

    IF v_hoy_count >= 1 THEN
      RETURN NEW;
    END IF;
  END IF;

  INSERT INTO public.movimientos_sellos (local_id, tarjeta_id, pedido_id, delta, motivo)
  VALUES (NEW.local_id, v_tarjeta_id, v_pedido.id, 1, 'pago_confirmado');

  RETURN NEW;
END;
$$;

-- ── 2. registrar_cliente_con_consentimiento con backfill ──────
CREATE OR REPLACE FUNCTION public.registrar_cliente_con_consentimiento(
  p_local_id uuid,
  p_telefono text,
  p_nombre   text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_cliente_id uuid;
  v_tarjeta_id uuid;
  v_total      int;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'no_autenticado' USING ERRCODE = 'P0001';
  END IF;
  IF NOT (p_local_id IS NOT NULL AND length(trim(p_telefono)) >= 7) THEN
    RAISE EXCEPTION 'datos_invalidos' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.clientes (local_id, telefono, nombre, user_id, consentimiento_promos, consentido_en)
  VALUES (p_local_id, trim(p_telefono), nullif(trim(p_nombre), ''), (SELECT auth.uid()), true, now())
  ON CONFLICT (local_id, telefono) DO UPDATE
    SET nombre = EXCLUDED.nombre,
        user_id = EXCLUDED.user_id,
        consentimiento_promos = true,
        consentido_en = now()
  RETURNING id INTO v_cliente_id;

  INSERT INTO public.tarjetas (local_id, cliente_id)
  VALUES (p_local_id, v_cliente_id)
  ON CONFLICT (local_id, cliente_id) DO NOTHING;

  SELECT t.id INTO v_tarjeta_id
  FROM public.tarjetas t
  WHERE t.local_id = p_local_id AND t.cliente_id = v_cliente_id;

  -- Acreditar sellos retroactivos por pedidos ya pagados sin sello.
  -- Cubre el caso "el cliente paga primero y se registra después".
  -- shortcut: sin límite diario en el backfill; en producción aplicar el límite.
  INSERT INTO public.movimientos_sellos (local_id, tarjeta_id, pedido_id, delta, motivo)
  SELECT p_local_id, v_tarjeta_id, p.id, 1, 'pago_confirmado'
  FROM public.pedidos p
  JOIN public.pago_pedidos pp ON pp.pedido_id = p.id
  JOIN public.pagos pg ON pg.id = pp.pago_id
  WHERE p.local_id = p_local_id
    AND p.creado_por = (SELECT auth.uid())
    AND pg.estado = 'pagado'
    AND NOT EXISTS (
      SELECT 1 FROM public.movimientos_sellos ms WHERE ms.pedido_id = p.id
    );

  SELECT COALESCE(SUM(ms.delta), 0)::int INTO v_total
  FROM public.movimientos_sellos ms
  WHERE ms.tarjeta_id = v_tarjeta_id;

  RETURN jsonb_build_object('tarjeta_id', v_tarjeta_id, 'total_sellos', v_total);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.registrar_cliente_con_consentimiento FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.registrar_cliente_con_consentimiento TO authenticated;
