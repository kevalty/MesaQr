-- Fix 2: WhatsApp number on locales
ALTER TABLE public.locales ADD COLUMN IF NOT EXISTS whatsapp_numero text;

-- Fix 3: Track confirmation timestamp for kitchen timer
ALTER TABLE public.pedidos ADD COLUMN IF NOT EXISTS confirmado_en timestamptz;

-- Backfill: already-confirmed orders use creado_en as approximation
UPDATE public.pedidos
SET confirmado_en = creado_en
WHERE estado_pedido IN ('confirmado', 'en_preparacion', 'listo', 'entregado')
  AND confirmado_en IS NULL;

-- avanzar_pedido: stamp confirmado_en on transition to 'confirmado' (cuenta_abierta)
CREATE OR REPLACE FUNCTION public.avanzar_pedido(
  p_pedido_id  uuid,
  p_nuevo_estado text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_pedido      public.pedidos;
  v_rol         text;
  v_transicion  boolean := false;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'no_autenticado' USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO v_pedido FROM public.pedidos WHERE id = p_pedido_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'pedido_no_encontrado' USING ERRCODE = 'P0001';
  END IF;

  SELECT rol INTO v_rol FROM public.miembros
  WHERE local_id = v_pedido.local_id AND user_id = (SELECT auth.uid());
  IF NOT FOUND THEN
    RAISE EXCEPTION 'no_autorizado' USING ERRCODE = 'P0001';
  END IF;

  v_transicion := CASE
    WHEN v_pedido.estado_pedido = 'confirmado'     AND p_nuevo_estado = 'en_preparacion' AND v_rol IN ('cocina','admin') THEN true
    WHEN v_pedido.estado_pedido = 'en_preparacion' AND p_nuevo_estado = 'listo'          AND v_rol IN ('cocina','admin') THEN true
    WHEN v_pedido.estado_pedido = 'listo'          AND p_nuevo_estado = 'entregado'      AND v_rol IN ('cajero','mesero','admin') THEN true
    WHEN v_pedido.estado_pedido = 'enviado'        AND p_nuevo_estado = 'confirmado'     AND v_rol IN ('cajero','mesero','admin') THEN true
    ELSE false
  END;

  IF NOT v_transicion THEN
    RAISE EXCEPTION 'transicion_invalida:%->%', v_pedido.estado_pedido, p_nuevo_estado USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.pedidos
  SET
    estado_pedido = p_nuevo_estado,
    confirmado_en = CASE WHEN p_nuevo_estado = 'confirmado' THEN now() ELSE confirmado_en END,
    version       = version + 1
  WHERE id = p_pedido_id;

  INSERT INTO public.eventos (local_id, actor, accion, entidad, entidad_id, antes, despues)
  VALUES (v_pedido.local_id, (SELECT auth.uid()), 'avanzar_pedido', 'pedidos', p_pedido_id,
          jsonb_build_object('estado', v_pedido.estado_pedido),
          jsonb_build_object('estado', p_nuevo_estado));

  RETURN jsonb_build_object('ok', true, 'estado', p_nuevo_estado);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.avanzar_pedido FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.avanzar_pedido TO authenticated;

-- confirmar_pago: stamp confirmado_en when order moves to 'confirmado' via transfer payment
CREATE OR REPLACE FUNCTION public.confirmar_pago(
  p_pago_id    uuid,
  p_verificado boolean
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_pago        public.pagos;
  v_rol         text;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'no_autenticado' USING ERRCODE = 'P0001';
  END IF;
  IF NOT p_verificado THEN
    RAISE EXCEPTION 'verificacion_requerida' USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO v_pago FROM public.pagos WHERE id = p_pago_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'pago_no_encontrado' USING ERRCODE = 'P0001';
  END IF;

  IF v_pago.estado NOT IN ('pendiente', 'en_revision') THEN
    RAISE EXCEPTION 'pago_ya_procesado' USING ERRCODE = 'P0001';
  END IF;

  SELECT rol INTO v_rol FROM public.miembros
  WHERE local_id = v_pago.local_id AND user_id = (SELECT auth.uid());
  IF v_rol NOT IN ('cajero', 'admin') THEN
    RAISE EXCEPTION 'no_autorizado' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.pagos
  SET estado = 'pagado', confirmado_por = (SELECT auth.uid())
  WHERE id = p_pago_id AND estado IN ('pendiente', 'en_revision');

  IF NOT FOUND THEN
    RAISE EXCEPTION 'pago_ya_confirmado_por_otro' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.pedidos p
  SET
    estado_pago   = 'pagado',
    estado_pedido = CASE WHEN p.estado_pedido = 'enviado' THEN 'confirmado' ELSE p.estado_pedido END,
    confirmado_en = CASE WHEN p.estado_pedido = 'enviado' THEN now() ELSE p.confirmado_en END,
    version       = version + 1
  FROM public.pago_pedidos pp
  WHERE pp.pago_id = p_pago_id AND pp.pedido_id = p.id;

  INSERT INTO public.eventos (local_id, actor, accion, entidad, entidad_id, despues)
  VALUES (v_pago.local_id, (SELECT auth.uid()), 'confirmar_pago', 'pagos', p_pago_id,
          jsonb_build_object('metodo', v_pago.metodo, 'monto', v_pago.monto_centavos));

  RETURN jsonb_build_object('ok', true);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.confirmar_pago FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.confirmar_pago TO authenticated;

-- cobrar_pedido: stamp confirmado_en (efectivo/tarjeta go directly to 'confirmado')
CREATE OR REPLACE FUNCTION public.cobrar_pedido(
  p_pedido_id uuid,
  p_metodo    text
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

  SELECT p.id INTO v_pago_id
  FROM public.pagos p
  JOIN public.pago_pedidos pp ON pp.pago_id = p.id
  WHERE pp.pedido_id = p_pedido_id AND p.estado = 'pagado'
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object('ok', true, 'pago_id', v_pago_id, 'idempotente', true);
  END IF;

  INSERT INTO public.pagos (local_id, sesion_id, metodo, monto_centavos, estado, confirmado_por)
  VALUES (v_pedido.local_id, v_pedido.sesion_id, p_metodo, v_pedido.total_centavos, 'pagado', (SELECT auth.uid()))
  RETURNING id INTO v_pago_id;

  INSERT INTO public.pago_pedidos (pago_id, pedido_id) VALUES (v_pago_id, p_pedido_id);

  UPDATE public.pedidos
  SET
    estado_pago   = 'pagado',
    estado_pedido = 'confirmado',
    confirmado_en = now(),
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
