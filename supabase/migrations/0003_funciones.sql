-- =============================================================
-- FASE 2 · Funciones de negocio
-- Toda función concedida a authenticated valida permisos y datos por sí misma.
-- =============================================================

-- ── HELPER: código corto de pedido (A-27, B-14, etc.) ────────
CREATE OR REPLACE FUNCTION public.generar_codigo_corto(p_local_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_codigo text;
  v_intentos int := 0;
BEGIN
  LOOP
    v_codigo := chr(65 + floor(random() * 26)::int) || '-' || lpad((floor(random() * 90) + 10)::text, 2, '0');
    -- Sin colisión en el día actual
    EXIT WHEN NOT EXISTS (
      SELECT 1 FROM public.pedidos
      WHERE local_id = p_local_id
        AND codigo_corto = v_codigo
        AND creado_en > now() - interval '24 hours'
    );
    v_intentos := v_intentos + 1;
    IF v_intentos > 200 THEN
      RAISE EXCEPTION 'codigo_agotado' USING ERRCODE = 'P0001';
    END IF;
  END LOOP;
  RETURN v_codigo;
END;
$$;

-- ── UNIRSE A MESA ─────────────────────────────────────────────
-- Recibe el token en claro del URL y busca por su hash.
-- Devuelve la sesión (crea una si no hay abierta).
CREATE OR REPLACE FUNCTION public.unirse_mesa(
  p_local_slug  text,
  p_mesa_token  text   -- token en claro del URL, se hashea aquí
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
  v_local_modo  text;
  v_sesion_id   uuid;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'no_autenticado' USING ERRCODE = 'P0001';
  END IF;

  v_token_hash := encode(sha256(p_mesa_token::bytea), 'hex');

  SELECT l.id, l.modo_cobro, m.id, m.numero
  INTO v_local_id, v_local_modo, v_mesa_id, v_mesa_numero
  FROM public.mesas m
  JOIN public.locales l ON l.id = m.local_id
  WHERE m.token_hash = v_token_hash
    AND l.slug = p_local_slug
    AND m.activa = true
    AND l.abierto = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'mesa_no_encontrada' USING ERRCODE = 'P0001';
  END IF;

  -- Reutilizar sesión abierta o crear una nueva
  SELECT id INTO v_sesion_id FROM public.sesiones_mesa
  WHERE mesa_id = v_mesa_id AND estado = 'abierta'
  ORDER BY creado_en DESC
  LIMIT 1;

  IF v_sesion_id IS NULL THEN
    INSERT INTO public.sesiones_mesa (mesa_id, estado)
    VALUES (v_mesa_id, 'abierta')
    RETURNING id INTO v_sesion_id;
  END IF;

  -- Registrar participante (idempotente)
  INSERT INTO public.participantes (sesion_id, user_id)
  VALUES (v_sesion_id, (SELECT auth.uid()))
  ON CONFLICT (sesion_id, user_id) DO NOTHING;

  RETURN jsonb_build_object(
    'sesion_id',   v_sesion_id,
    'mesa_numero', v_mesa_numero,
    'local_id',    v_local_id,
    'modo_cobro',  v_local_modo
  );
END;
$$;
REVOKE EXECUTE ON FUNCTION public.unirse_mesa FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.unirse_mesa TO authenticated;

-- ── CREAR PEDIDO ──────────────────────────────────────────────
-- Los precios se calculan desde la DB, nunca del cliente.
-- Idempotente por clave_idempotencia.
CREATE OR REPLACE FUNCTION public.crear_pedido(
  p_sesion_id          uuid,
  p_items              jsonb,  -- [{producto_id, cantidad, modificadores_ids[], nota}]
  p_nombre_cliente     text,
  p_clave_idempotencia text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_local         public.locales;
  v_sesion        public.sesiones_mesa;
  v_pedido_id     uuid;
  v_codigo        text;
  v_total         int := 0;
  v_elem          jsonb;
  v_producto      public.productos;
  v_cantidad      int;
  v_precio_item   int;
  v_mods_nombres  jsonb;
  v_nota          text;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'no_autenticado' USING ERRCODE = 'P0001';
  END IF;

  -- Idempotencia: si el pedido ya existe, devolverlo
  SELECT id INTO v_pedido_id FROM public.pedidos
  WHERE clave_idempotencia = p_clave_idempotencia;
  IF FOUND THEN
    RETURN jsonb_build_object('pedido_id', v_pedido_id, 'idempotente', true);
  END IF;

  -- Validar sesión
  SELECT * INTO v_sesion FROM public.sesiones_mesa
  WHERE id = p_sesion_id AND estado = 'abierta';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'sesion_invalida' USING ERRCODE = 'P0001';
  END IF;

  -- Validar que el usuario es participante
  IF NOT EXISTS (
    SELECT 1 FROM public.participantes
    WHERE sesion_id = p_sesion_id AND user_id = (SELECT auth.uid())
  ) THEN
    RAISE EXCEPTION 'no_autorizado' USING ERRCODE = 'P0001';
  END IF;

  -- Obtener local activo
  SELECT l.* INTO v_local
  FROM public.locales l
  JOIN public.mesas m ON m.local_id = l.id
  WHERE m.id = v_sesion.mesa_id AND l.abierto = true;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'local_cerrado' USING ERRCODE = 'P0001';
  END IF;

  -- Validar conteo de ítems (máx. 20 líneas)
  IF jsonb_array_length(p_items) = 0 OR jsonb_array_length(p_items) > 20 THEN
    RAISE EXCEPTION 'items_invalidos' USING ERRCODE = 'P0001';
  END IF;

  -- Generar código corto
  v_codigo := public.generar_codigo_corto(v_local.id);

  -- Crear pedido
  INSERT INTO public.pedidos (
    local_id, sesion_id, creado_por, canal,
    codigo_corto, estado_pedido, estado_pago,
    total_centavos, clave_idempotencia
  ) VALUES (
    v_local.id, p_sesion_id, (SELECT auth.uid()), 'mesa',
    v_codigo, 'enviado', 'pendiente',
    0, p_clave_idempotencia
  ) RETURNING id INTO v_pedido_id;

  -- Actualizar nombre del participante
  UPDATE public.participantes
  SET nombre = p_nombre_cliente
  WHERE sesion_id = p_sesion_id AND user_id = (SELECT auth.uid());

  -- Procesar ítems: precio siempre de la DB
  FOR v_elem IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_cantidad := (v_elem->>'cantidad')::int;
    IF v_cantidad < 1 OR v_cantidad > 50 THEN
      RAISE EXCEPTION 'cantidad_invalida' USING ERRCODE = 'P0001';
    END IF;

    SELECT * INTO v_producto FROM public.productos
    WHERE id = (v_elem->>'producto_id')::uuid
      AND local_id = v_local.id
      AND disponible = true;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'producto_no_disponible:%', (v_elem->>'producto_id') USING ERRCODE = 'P0001';
    END IF;

    -- Sumar modificadores desde la DB
    v_precio_item := v_producto.precio_centavos;
    SELECT COALESCE(sum(mo.extra_centavos), 0) INTO v_precio_item
    FROM jsonb_array_elements_text(COALESCE(v_elem->'modificadores_ids', '[]'::jsonb)) AS mid
    JOIN public.modificadores mo ON mo.id = mid::uuid
    WHERE mo.local_id = v_local.id AND mo.disponible = true;

    v_precio_item := v_producto.precio_centavos + v_precio_item;

    -- Snapshot de nombres de modificadores para mostrar
    SELECT COALESCE(jsonb_agg(mo.nombre), '[]'::jsonb) INTO v_mods_nombres
    FROM jsonb_array_elements_text(COALESCE(v_elem->'modificadores_ids', '[]'::jsonb)) AS mid
    JOIN public.modificadores mo ON mo.id = mid::uuid;

    v_nota := left(COALESCE(v_elem->>'nota', ''), 140);

    INSERT INTO public.pedido_items (
      local_id, pedido_id, producto_id,
      nombre_snapshot, precio_snapshot,
      cantidad, modificadores_json, nota
    ) VALUES (
      v_local.id, v_pedido_id, v_producto.id,
      v_producto.nombre, v_precio_item,
      v_cantidad, v_mods_nombres, v_nota
    );

    v_total := v_total + (v_precio_item * v_cantidad);
  END LOOP;

  -- Actualizar total calculado
  UPDATE public.pedidos SET total_centavos = v_total WHERE id = v_pedido_id;

  -- Registrar evento
  INSERT INTO public.eventos (local_id, actor, accion, entidad, entidad_id, despues)
  VALUES (v_local.id, (SELECT auth.uid()), 'crear_pedido', 'pedidos', v_pedido_id,
          jsonb_build_object('codigo', v_codigo, 'total', v_total));

  RETURN jsonb_build_object(
    'pedido_id', v_pedido_id,
    'codigo',    v_codigo,
    'total',     v_total
  );
END;
$$;
REVOKE EXECUTE ON FUNCTION public.crear_pedido FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.crear_pedido TO authenticated;

-- ── AVANZAR PEDIDO (cocina: confirmado → en_preparacion → listo → entregado) ──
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

  -- Verificar que el usuario es miembro del local
  SELECT rol INTO v_rol FROM public.miembros
  WHERE local_id = v_pedido.local_id AND user_id = (SELECT auth.uid());
  IF NOT FOUND THEN
    RAISE EXCEPTION 'no_autorizado' USING ERRCODE = 'P0001';
  END IF;

  -- Máquina de estados con validación de rol
  v_transicion := CASE
    WHEN v_pedido.estado_pedido = 'confirmado'     AND p_nuevo_estado = 'en_preparacion' AND v_rol IN ('cocina','admin') THEN true
    WHEN v_pedido.estado_pedido = 'en_preparacion' AND p_nuevo_estado = 'listo'          AND v_rol IN ('cocina','admin') THEN true
    WHEN v_pedido.estado_pedido = 'listo'          AND p_nuevo_estado = 'entregado'      AND v_rol IN ('cajero','mesero','admin') THEN true
    -- cuenta_abierta: cajero puede confirmar desde enviado
    WHEN v_pedido.estado_pedido = 'enviado'        AND p_nuevo_estado = 'confirmado'     AND v_rol IN ('cajero','mesero','admin') THEN true
    ELSE false
  END;

  IF NOT v_transicion THEN
    RAISE EXCEPTION 'transicion_invalida:%->%', v_pedido.estado_pedido, p_nuevo_estado USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.pedidos
  SET estado_pedido = p_nuevo_estado, version = version + 1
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

-- ── CONFIRMAR PAGO (caja) ─────────────────────────────────────
CREATE OR REPLACE FUNCTION public.confirmar_pago(
  p_pago_id    uuid,
  p_verificado boolean  -- caja debe tildar la lista de verificación
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_pago        public.pagos;
  v_pedido      public.pedidos;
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

  -- Concurrencia: actualización condicional (si otro cajero ya confirmó, falla)
  UPDATE public.pagos
  SET estado = 'pagado', confirmado_por = (SELECT auth.uid())
  WHERE id = p_pago_id AND estado IN ('pendiente', 'en_revision');

  IF NOT FOUND THEN
    RAISE EXCEPTION 'pago_ya_confirmado_por_otro' USING ERRCODE = 'P0001';
  END IF;

  -- Actualizar pedidos vinculados
  UPDATE public.pedidos p
  SET estado_pago = 'pagado',
      estado_pedido = CASE
        WHEN p.estado_pedido = 'enviado' THEN 'confirmado'
        ELSE p.estado_pedido
      END,
      version = version + 1
  FROM public.pago_pedidos pp
  WHERE pp.pago_id = p_pago_id AND pp.pedido_id = p.id;

  -- El trigger handle_sello se dispara desde la tabla pagos

  INSERT INTO public.eventos (local_id, actor, accion, entidad, entidad_id, despues)
  VALUES (v_pago.local_id, (SELECT auth.uid()), 'confirmar_pago', 'pagos', p_pago_id,
          jsonb_build_object('metodo', v_pago.metodo, 'monto', v_pago.monto_centavos));

  RETURN jsonb_build_object('ok', true);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.confirmar_pago FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.confirmar_pago TO authenticated;

-- ── RECHAZAR PAGO ─────────────────────────────────────────────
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

  UPDATE public.pagos SET estado = 'rechazado' WHERE id = p_pago_id;

  -- El pedido vuelve a pendiente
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

-- ── ANULAR PEDIDO ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.anular_pedido(
  p_pedido_id uuid,
  p_motivo    text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_pedido public.pedidos;
  v_rol    text;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'no_autenticado' USING ERRCODE = 'P0001';
  END IF;
  IF COALESCE(trim(p_motivo), '') = '' THEN
    RAISE EXCEPTION 'motivo_requerido' USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO v_pedido FROM public.pedidos WHERE id = p_pedido_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'pedido_no_encontrado' USING ERRCODE = 'P0001'; END IF;
  IF v_pedido.estado_pedido = 'anulado' THEN
    RAISE EXCEPTION 'ya_anulado' USING ERRCODE = 'P0001';
  END IF;

  SELECT rol INTO v_rol FROM public.miembros
  WHERE local_id = v_pedido.local_id AND user_id = (SELECT auth.uid());
  IF v_rol NOT IN ('cajero', 'admin') THEN
    RAISE EXCEPTION 'no_autorizado' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.pedidos
  SET estado_pedido = 'anulado', motivo_anulacion = left(p_motivo, 500), version = version + 1
  WHERE id = p_pedido_id;

  INSERT INTO public.eventos (local_id, actor, accion, entidad, entidad_id, antes, despues)
  VALUES (v_pedido.local_id, (SELECT auth.uid()), 'anular_pedido', 'pedidos', p_pedido_id,
          jsonb_build_object('estado', v_pedido.estado_pedido),
          jsonb_build_object('motivo', left(p_motivo, 500)));

  RETURN jsonb_build_object('ok', true);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.anular_pedido FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.anular_pedido TO authenticated;

-- ── CREAR AVISO (llamar mesero, pedir cuenta) ─────────────────
CREATE OR REPLACE FUNCTION public.crear_aviso(
  p_sesion_id uuid,
  p_tipo      text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_sesion   public.sesiones_mesa;
  v_local_id uuid;
  v_aviso_id uuid;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'no_autenticado' USING ERRCODE = 'P0001';
  END IF;
  IF p_tipo NOT IN ('llamar_mesero', 'pedir_cuenta', 'otro') THEN
    RAISE EXCEPTION 'tipo_invalido' USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO v_sesion FROM public.sesiones_mesa
  WHERE id = p_sesion_id AND estado = 'abierta';
  IF NOT FOUND THEN RAISE EXCEPTION 'sesion_invalida' USING ERRCODE = 'P0001'; END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.participantes
    WHERE sesion_id = p_sesion_id AND user_id = (SELECT auth.uid())
  ) THEN
    RAISE EXCEPTION 'no_autorizado' USING ERRCODE = 'P0001';
  END IF;

  SELECT local_id INTO v_local_id FROM public.mesas WHERE id = v_sesion.mesa_id;

  INSERT INTO public.avisos (local_id, sesion_id, tipo)
  VALUES (v_local_id, p_sesion_id, p_tipo)
  RETURNING id INTO v_aviso_id;

  RETURN jsonb_build_object('aviso_id', v_aviso_id);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.crear_aviso FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.crear_aviso TO authenticated;

-- ── REGISTRAR COMPROBANTE (sha256 calculado en servidor) ──────
-- Esta función recibe el sha256 desde el servidor Next.js (no del cliente)
-- Por eso solo se concede a service_role
CREATE OR REPLACE FUNCTION public.registrar_comprobante(
  p_pago_id  uuid,
  p_ruta     text,
  p_sha256   text,
  p_bytes    int,
  p_local_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_pago public.pagos;
BEGIN
  -- Solo invocado desde servidor con service_role
  SELECT * INTO v_pago FROM public.pagos WHERE id = p_pago_id AND local_id = p_local_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'pago_no_encontrado' USING ERRCODE = 'P0001'; END IF;

  -- Detectar comprobante duplicado
  IF EXISTS (SELECT 1 FROM public.comprobantes WHERE sha256 = p_sha256) THEN
    RAISE EXCEPTION 'comprobante_duplicado' USING ERRCODE = 'P0001';
  END IF;

  IF p_bytes <= 0 OR p_bytes > 5242880 THEN  -- máx 5 MB
    RAISE EXCEPTION 'tamaño_invalido' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.comprobantes (local_id, pago_id, ruta, sha256, bytes, subido_por)
  VALUES (p_local_id, p_pago_id, p_ruta, p_sha256, p_bytes, auth.uid());

  UPDATE public.pagos SET estado = 'en_revision' WHERE id = p_pago_id;

  UPDATE public.pedidos p
  SET estado_pago = 'en_revision', version = version + 1
  FROM public.pago_pedidos pp
  WHERE pp.pago_id = p_pago_id AND pp.pedido_id = p.id;

  RETURN jsonb_build_object('ok', true);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.registrar_comprobante FROM PUBLIC, anon, authenticated;
GRANT  EXECUTE ON FUNCTION public.registrar_comprobante TO service_role;
