-- =============================================================
-- FASE 5 · Transferencia, factura, sellos
-- =============================================================

-- ── Columnas nuevas ──────────────────────────────────────────
ALTER TABLE public.pagos    ADD COLUMN IF NOT EXISTS motivo_rechazo text;
ALTER TABLE public.clientes ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id);

-- ── Actualizar rechazar_pago para guardar motivo visible ─────
CREATE OR REPLACE FUNCTION public.rechazar_pago(
  p_pago_id uuid,
  p_motivo  text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_pago public.pagos;
  v_rol  text;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'no_autenticado' USING ERRCODE = 'P0001';
  END IF;
  IF COALESCE(trim(p_motivo), '') = '' THEN
    RAISE EXCEPTION 'motivo_requerido' USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO v_pago FROM public.pagos WHERE id = p_pago_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'pago_no_encontrado' USING ERRCODE = 'P0001'; END IF;
  IF v_pago.estado != 'en_revision' THEN
    RAISE EXCEPTION 'solo_se_rechaza_en_revision' USING ERRCODE = 'P0001';
  END IF;

  SELECT rol INTO v_rol FROM public.miembros
  WHERE local_id = v_pago.local_id AND user_id = (SELECT auth.uid());
  IF v_rol NOT IN ('cajero', 'admin') THEN
    RAISE EXCEPTION 'no_autorizado' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.pagos
  SET estado = 'rechazado', motivo_rechazo = left(p_motivo, 500)
  WHERE id = p_pago_id;

  UPDATE public.pedidos p
  SET estado_pago = 'pendiente', version = version + 1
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

-- ── Corregir trigger handle_sello: usar user_id del cliente ──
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

  -- Buscar tarjeta del cliente por user_id del creador del pedido
  SELECT t.id INTO v_tarjeta_id
  FROM public.clientes c
  JOIN public.tarjetas t ON t.cliente_id = c.id AND t.local_id = NEW.local_id
  WHERE c.local_id = NEW.local_id
    AND c.user_id = v_pedido.creado_por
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

-- ── iniciar_pago_transferencia ────────────────────────────────
CREATE OR REPLACE FUNCTION public.iniciar_pago_transferencia(
  p_pedido_id uuid,
  p_local_id  uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_pedido public.pedidos;
  v_pago_id uuid;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'no_autenticado' USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO v_pedido FROM public.pedidos
  WHERE id = p_pedido_id AND local_id = p_local_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'pedido_no_encontrado' USING ERRCODE = 'P0001';
  END IF;

  -- Solo el creador puede iniciar el pago
  IF v_pedido.creado_por != (SELECT auth.uid()) THEN
    RAISE EXCEPTION 'no_autorizado' USING ERRCODE = 'P0001';
  END IF;

  IF v_pedido.estado_pago NOT IN ('pendiente', 'rechazado') THEN
    -- Ya hay un pago en curso: devolver el existente
    SELECT pp.pago_id INTO v_pago_id
    FROM public.pago_pedidos pp
    JOIN public.pagos pg ON pg.id = pp.pago_id
    WHERE pp.pedido_id = p_pedido_id
      AND pg.metodo = 'transferencia'
      AND pg.estado IN ('pendiente', 'en_revision')
    LIMIT 1;
    IF v_pago_id IS NOT NULL THEN
      RETURN jsonb_build_object('pago_id', v_pago_id);
    END IF;
  END IF;

  INSERT INTO public.pagos (local_id, sesion_id, metodo, monto_centavos, estado)
  VALUES (p_local_id, v_pedido.sesion_id, 'transferencia', v_pedido.total_centavos, 'pendiente')
  RETURNING id INTO v_pago_id;

  INSERT INTO public.pago_pedidos (pago_id, pedido_id) VALUES (v_pago_id, p_pedido_id);

  RETURN jsonb_build_object('pago_id', v_pago_id);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.iniciar_pago_transferencia FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.iniciar_pago_transferencia TO authenticated;

-- ── get_pago_id_por_pedido (cliente consulta su propio pago) ──
CREATE OR REPLACE FUNCTION public.get_pago_id_por_pedido(
  p_pedido_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_pedido public.pedidos;
  v_pago_id uuid;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'no_autenticado' USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO v_pedido FROM public.pedidos WHERE id = p_pedido_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'pedido_no_encontrado' USING ERRCODE = 'P0001';
  END IF;

  -- Solo el creador o participante de la sesión puede consultar
  IF v_pedido.creado_por != (SELECT auth.uid()) AND NOT EXISTS (
    SELECT 1 FROM public.participantes
    WHERE sesion_id = v_pedido.sesion_id AND user_id = (SELECT auth.uid())
  ) THEN
    RAISE EXCEPTION 'no_autorizado' USING ERRCODE = 'P0001';
  END IF;

  SELECT pg.id INTO v_pago_id
  FROM public.pago_pedidos pp
  JOIN public.pagos pg ON pg.id = pp.pago_id
  WHERE pp.pedido_id = p_pedido_id
    AND pg.estado IN ('pendiente', 'en_revision', 'pagado')
  ORDER BY pg.creado_en DESC
  LIMIT 1;

  RETURN jsonb_build_object('pago_id', v_pago_id);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.get_pago_id_por_pedido FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.get_pago_id_por_pedido TO authenticated;

-- ── get_pago_activo_caja (caja consulta pago + comprobante) ──
CREATE OR REPLACE FUNCTION public.get_pago_activo_caja(
  p_pedido_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_pedido          public.pedidos;
  v_rol             text;
  v_pago            public.pagos;
  v_comprobante_ruta text;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'no_autenticado' USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO v_pedido FROM public.pedidos WHERE id = p_pedido_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'pedido_no_encontrado' USING ERRCODE = 'P0001'; END IF;

  SELECT rol INTO v_rol FROM public.miembros
  WHERE local_id = v_pedido.local_id AND user_id = (SELECT auth.uid());
  IF v_rol NOT IN ('cajero', 'admin') THEN
    RAISE EXCEPTION 'no_autorizado' USING ERRCODE = 'P0001';
  END IF;

  SELECT pg.* INTO v_pago
  FROM public.pago_pedidos pp
  JOIN public.pagos pg ON pg.id = pp.pago_id
  WHERE pp.pedido_id = p_pedido_id
    AND pg.estado IN ('pendiente', 'en_revision', 'pagado', 'rechazado')
  ORDER BY pg.creado_en DESC
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('pago_id', null);
  END IF;

  SELECT ruta INTO v_comprobante_ruta
  FROM public.comprobantes
  WHERE pago_id = v_pago.id
  ORDER BY creado_en DESC
  LIMIT 1;

  RETURN jsonb_build_object(
    'pago_id',         v_pago.id,
    'metodo',          v_pago.metodo,
    'estado',          v_pago.estado,
    'monto_centavos',  v_pago.monto_centavos,
    'motivo_rechazo',  v_pago.motivo_rechazo,
    'comprobante_ruta', v_comprobante_ruta
  );
END;
$$;
REVOKE EXECUTE ON FUNCTION public.get_pago_activo_caja FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.get_pago_activo_caja TO authenticated;

-- ── guardar_datos_factura ─────────────────────────────────────
CREATE OR REPLACE FUNCTION public.guardar_datos_factura(
  p_pago_id    uuid,
  p_tipo_id    text,
  p_numero_id  text,
  p_razon_social text,
  p_correo     text,
  p_direccion  text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_pago     public.pagos;
  v_codigo   text;
  v_df_id    uuid;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'no_autenticado' USING ERRCODE = 'P0001';
  END IF;
  IF p_tipo_id NOT IN ('cedula', 'ruc', 'pasaporte') THEN
    RAISE EXCEPTION 'tipo_id_invalido' USING ERRCODE = 'P0001';
  END IF;
  IF COALESCE(trim(p_numero_id), '') = '' OR COALESCE(trim(p_razon_social), '') = '' THEN
    RAISE EXCEPTION 'datos_requeridos' USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO v_pago FROM public.pagos WHERE id = p_pago_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'pago_no_encontrado' USING ERRCODE = 'P0001'; END IF;

  -- Verificar que el llamador es participante del pedido asociado al pago
  IF NOT EXISTS (
    SELECT 1 FROM public.pago_pedidos pp
    JOIN public.pedidos p ON p.id = pp.pedido_id
    JOIN public.participantes pa ON pa.sesion_id = p.sesion_id
    WHERE pp.pago_id = p_pago_id AND pa.user_id = (SELECT auth.uid())
  ) AND NOT EXISTS (
    -- O es cajero/admin del local (puede cargar datos en nombre del cliente)
    SELECT 1 FROM public.miembros
    WHERE local_id = v_pago.local_id AND user_id = (SELECT auth.uid())
      AND rol IN ('cajero', 'admin')
  ) THEN
    RAISE EXCEPTION 'no_autorizado' USING ERRCODE = 'P0001';
  END IF;

  -- código QR opaco (sin datos personales)
  v_codigo := encode(gen_random_bytes(16), 'hex');

  INSERT INTO public.datos_factura (
    local_id, pago_id, tipo_id, numero_id, razon_social, correo, direccion, codigo_qr
  ) VALUES (
    v_pago.local_id, p_pago_id,
    p_tipo_id, trim(p_numero_id), trim(p_razon_social),
    nullif(trim(p_correo), ''), nullif(trim(p_direccion), ''),
    v_codigo
  )
  ON CONFLICT (pago_id) DO UPDATE
    SET tipo_id = EXCLUDED.tipo_id, numero_id = EXCLUDED.numero_id,
        razon_social = EXCLUDED.razon_social, correo = EXCLUDED.correo,
        direccion = EXCLUDED.direccion
  RETURNING id INTO v_df_id;

  -- Si ON CONFLICT actualizó, mantener el código QR original
  SELECT codigo_qr INTO v_codigo FROM public.datos_factura WHERE id = v_df_id;

  RETURN jsonb_build_object('codigo_qr', v_codigo);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.guardar_datos_factura FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.guardar_datos_factura TO authenticated;

-- ── get_datos_factura_por_codigo (caja) ──────────────────────
CREATE OR REPLACE FUNCTION public.get_datos_factura_por_codigo(
  p_codigo_qr text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_df  public.datos_factura;
  v_rol text;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'no_autenticado' USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO v_df FROM public.datos_factura WHERE codigo_qr = p_codigo_qr;
  IF NOT FOUND THEN RAISE EXCEPTION 'factura_no_encontrada' USING ERRCODE = 'P0001'; END IF;

  SELECT rol INTO v_rol FROM public.miembros
  WHERE local_id = v_df.local_id AND user_id = (SELECT auth.uid());
  IF v_rol NOT IN ('cajero', 'admin') THEN
    RAISE EXCEPTION 'no_autorizado' USING ERRCODE = 'P0001';
  END IF;

  RETURN jsonb_build_object(
    'id',          v_df.id,
    'tipo_id',     v_df.tipo_id,
    'numero_id',   v_df.numero_id,
    'razon_social', v_df.razon_social,
    'correo',      v_df.correo,
    'direccion',   v_df.direccion,
    'facturado_en', v_df.facturado_en,
    'codigo_qr',   v_df.codigo_qr
  );
END;
$$;
REVOKE EXECUTE ON FUNCTION public.get_datos_factura_por_codigo FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.get_datos_factura_por_codigo TO authenticated;

-- ── get_tarjeta_cliente ───────────────────────────────────────
CREATE OR REPLACE FUNCTION public.get_tarjeta_cliente(
  p_local_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_tarjeta_id  uuid;
  v_total       int;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'no_autenticado' USING ERRCODE = 'P0001';
  END IF;

  SELECT t.id, COALESCE(SUM(ms.delta), 0)::int
  INTO v_tarjeta_id, v_total
  FROM public.clientes c
  JOIN public.tarjetas t ON t.cliente_id = c.id AND t.local_id = p_local_id
  LEFT JOIN public.movimientos_sellos ms ON ms.tarjeta_id = t.id
  WHERE c.local_id = p_local_id AND c.user_id = (SELECT auth.uid())
  GROUP BY t.id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('tarjeta_id', null, 'total_sellos', 0);
  END IF;

  RETURN jsonb_build_object('tarjeta_id', v_tarjeta_id, 'total_sellos', v_total);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.get_tarjeta_cliente FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.get_tarjeta_cliente TO authenticated;

-- ── registrar_cliente_con_consentimiento ──────────────────────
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

  SELECT t.id, COALESCE(SUM(ms.delta), 0)::int
  INTO v_tarjeta_id, v_total
  FROM public.tarjetas t
  LEFT JOIN public.movimientos_sellos ms ON ms.tarjeta_id = t.id
  WHERE t.local_id = p_local_id AND t.cliente_id = v_cliente_id
  GROUP BY t.id;

  RETURN jsonb_build_object('tarjeta_id', v_tarjeta_id, 'total_sellos', v_total);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.registrar_cliente_con_consentimiento FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.registrar_cliente_con_consentimiento TO authenticated;

-- ── atender_aviso ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.atender_aviso(
  p_aviso_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_aviso public.avisos;
  v_rol   text;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'no_autenticado' USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO v_aviso FROM public.avisos WHERE id = p_aviso_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'aviso_no_encontrado' USING ERRCODE = 'P0001'; END IF;

  SELECT rol INTO v_rol FROM public.miembros
  WHERE local_id = v_aviso.local_id AND user_id = (SELECT auth.uid());
  IF NOT FOUND THEN RAISE EXCEPTION 'no_autorizado' USING ERRCODE = 'P0001'; END IF;

  UPDATE public.avisos
  SET atendido_por = (SELECT auth.uid()), atendido_en = now()
  WHERE id = p_aviso_id AND atendido_en IS NULL;

  RETURN jsonb_build_object('ok', true);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.atender_aviso FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.atender_aviso TO authenticated;

-- ── marcar_facturado ──────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.marcar_facturado(
  p_codigo_qr text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_df  public.datos_factura;
  v_rol text;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'no_autenticado' USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO v_df FROM public.datos_factura WHERE codigo_qr = p_codigo_qr;
  IF NOT FOUND THEN RAISE EXCEPTION 'factura_no_encontrada' USING ERRCODE = 'P0001'; END IF;

  SELECT rol INTO v_rol FROM public.miembros
  WHERE local_id = v_df.local_id AND user_id = (SELECT auth.uid());
  IF v_rol NOT IN ('cajero', 'admin') THEN
    RAISE EXCEPTION 'no_autorizado' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.datos_factura SET facturado_en = now() WHERE codigo_qr = p_codigo_qr;

  RETURN jsonb_build_object('ok', true);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.marcar_facturado FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.marcar_facturado TO authenticated;

-- ── get_motivo_rechazo_pedido (cliente ve por qué fue rechazado) ─
CREATE OR REPLACE FUNCTION public.get_motivo_rechazo_pedido(
  p_pedido_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_pedido public.pedidos;
  v_motivo text;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'no_autenticado' USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO v_pedido FROM public.pedidos WHERE id = p_pedido_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'pedido_no_encontrado' USING ERRCODE = 'P0001'; END IF;

  IF v_pedido.creado_por != (SELECT auth.uid()) AND NOT EXISTS (
    SELECT 1 FROM public.participantes
    WHERE sesion_id = v_pedido.sesion_id AND user_id = (SELECT auth.uid())
  ) THEN
    RAISE EXCEPTION 'no_autorizado' USING ERRCODE = 'P0001';
  END IF;

  SELECT pg.motivo_rechazo INTO v_motivo
  FROM public.pago_pedidos pp
  JOIN public.pagos pg ON pg.id = pp.pago_id
  WHERE pp.pedido_id = p_pedido_id AND pg.estado = 'rechazado'
  ORDER BY pg.creado_en DESC
  LIMIT 1;

  RETURN jsonb_build_object('motivo', v_motivo);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.get_motivo_rechazo_pedido FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.get_motivo_rechazo_pedido TO authenticated;
