-- =============================================================
-- FASE 4 · Función cobrar_pedido
-- Cajero cobra efectivo/tarjeta en un solo paso:
-- crea registro de pago y avanza el pedido a confirmado.
-- =============================================================

CREATE OR REPLACE FUNCTION public.cobrar_pedido(
  p_pedido_id uuid,
  p_metodo    text   -- 'efectivo' | 'tarjeta'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_pedido  public.pedidos;
  v_rol     text;
  v_pago_id uuid;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'no_autenticado' USING ERRCODE = 'P0001';
  END IF;

  IF p_metodo NOT IN ('efectivo', 'tarjeta') THEN
    RAISE EXCEPTION 'metodo_invalido' USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO v_pedido FROM public.pedidos WHERE id = p_pedido_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'pedido_no_encontrado' USING ERRCODE = 'P0001';
  END IF;

  IF v_pedido.estado_pedido != 'enviado' THEN
    RAISE EXCEPTION 'pedido_no_cobrable:%', v_pedido.estado_pedido USING ERRCODE = 'P0001';
  END IF;

  SELECT rol INTO v_rol FROM public.miembros
  WHERE local_id = v_pedido.local_id AND user_id = (SELECT auth.uid());
  IF v_rol NOT IN ('cajero', 'admin') THEN
    RAISE EXCEPTION 'no_autorizado' USING ERRCODE = 'P0001';
  END IF;

  -- Idempotencia: si ya tiene pago pagado, devolver
  SELECT p.id INTO v_pago_id
  FROM public.pagos p
  JOIN public.pago_pedidos pp ON pp.pago_id = p.id
  WHERE pp.pedido_id = p_pedido_id AND p.estado = 'pagado'
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object('ok', true, 'pago_id', v_pago_id, 'idempotente', true);
  END IF;

  -- Crear registro de pago confirmado
  INSERT INTO public.pagos (local_id, sesion_id, metodo, monto_centavos, estado, confirmado_por)
  VALUES (v_pedido.local_id, v_pedido.sesion_id, p_metodo, v_pedido.total_centavos, 'pagado', (SELECT auth.uid()))
  RETURNING id INTO v_pago_id;

  -- Vincular pago con pedido
  INSERT INTO public.pago_pedidos (pago_id, pedido_id) VALUES (v_pago_id, p_pedido_id);

  -- Avanzar estados del pedido
  UPDATE public.pedidos
  SET
    estado_pago   = 'pagado',
    estado_pedido = 'confirmado',
    version       = version + 1
  WHERE id = p_pedido_id;

  INSERT INTO public.eventos (local_id, actor, accion, entidad, entidad_id, despues)
  VALUES (v_pedido.local_id, (SELECT auth.uid()), 'cobrar_pedido', 'pagos', v_pago_id,
          jsonb_build_object('metodo', p_metodo, 'monto', v_pedido.total_centavos));

  RETURN jsonb_build_object('ok', true, 'pago_id', v_pago_id);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.cobrar_pedido FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.cobrar_pedido TO authenticated;
