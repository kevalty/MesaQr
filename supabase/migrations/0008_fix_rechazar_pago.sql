-- Corrige rechazar_pago: estado_pago del pedido debe quedar 'rechazado',
-- no 'pendiente', para que el cliente vea el motivo y pueda re-subir.
CREATE OR REPLACE FUNCTION public.rechazar_pago(p_pago_id uuid, p_motivo text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_pago public.pagos;
BEGIN
  SELECT * INTO v_pago FROM public.pagos WHERE id = p_pago_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'pago_no_encontrado');
  END IF;

  IF v_pago.estado NOT IN ('pendiente', 'en_revision') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'pago_no_rechazable');
  END IF;

  -- Verificar que el usuario es cajero o admin del local
  IF NOT EXISTS (
    SELECT 1 FROM public.miembros
    WHERE user_id = auth.uid() AND local_id = v_pago.local_id
      AND rol IN ('cajero', 'admin')
  ) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'sin_permiso');
  END IF;

  UPDATE public.pagos
  SET estado = 'rechazado', motivo_rechazo = left(p_motivo, 500)
  WHERE id = p_pago_id;

  -- 'rechazado' para que el cliente vea el motivo y pueda re-subir
  UPDATE public.pedidos p
  SET estado_pago = 'rechazado', version = version + 1
  FROM public.pago_pedidos pp
  WHERE pp.pago_id = p_pago_id AND pp.pedido_id = p.id;

  INSERT INTO public.eventos (local_id, actor, accion, entidad, entidad_id, despues)
  VALUES (v_pago.local_id, (SELECT auth.uid()), 'rechazar_pago', 'pagos', p_pago_id,
          jsonb_build_object('motivo', left(p_motivo, 500)));

  RETURN jsonb_build_object('ok', true);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.rechazar_pago FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.rechazar_pago TO authenticated;
