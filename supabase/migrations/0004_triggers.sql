-- =============================================================
-- FASE 2 · Triggers
-- =============================================================

-- ── SELLO: se otorga al confirmar un pago ────────────────────
CREATE OR REPLACE FUNCTION public.handle_sello()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_sesion     public.sesiones_mesa;
  v_local      public.locales;
  v_pedido     public.pedidos;
  v_cliente_id uuid;
  v_tarjeta_id uuid;
  v_hoy_count  int;
BEGIN
  -- Solo actuar al pasar a 'pagado'
  IF NEW.estado != 'pagado' OR OLD.estado = 'pagado' THEN
    RETURN NEW;
  END IF;

  -- Obtener el pedido y sesión
  SELECT p.*, s.* INTO v_pedido
  FROM public.pago_pedidos pp
  JOIN public.pedidos p ON p.id = pp.pedido_id
  JOIN public.sesiones_mesa s ON s.id = p.sesion_id
  WHERE pp.pago_id = NEW.id
  LIMIT 1;

  IF NOT FOUND OR v_pedido.sesion_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT * INTO v_local FROM public.locales WHERE id = NEW.local_id;

  -- Buscar cliente por teléfono registrado en participantes (si existe)
  -- shortcut: el teléfono se guarda en clientes; la tarjeta se crea al registrarlo
  -- por ahora el sello se otorga si ya existe la tarjeta del cliente

  SELECT t.id INTO v_tarjeta_id
  FROM public.participantes pa
  JOIN public.clientes c ON c.local_id = NEW.local_id
  JOIN public.tarjetas t ON t.cliente_id = c.id AND t.local_id = NEW.local_id
  WHERE pa.sesion_id = v_pedido.sesion_id
    AND pa.user_id = v_pedido.creado_por
  LIMIT 1;

  IF v_tarjeta_id IS NULL THEN
    RETURN NEW;  -- sin tarjeta registrada, no hay sello
  END IF;

  -- Respetar tope diario (excepto locales demo)
  IF NOT v_local.es_demo THEN
    SELECT count(*) INTO v_hoy_count
    FROM public.movimientos_sellos
    WHERE tarjeta_id = v_tarjeta_id
      AND delta > 0
      AND creado_en > now() - interval '24 hours';

    IF v_hoy_count >= 1 THEN  -- tope diario inicial: 1
      RETURN NEW;
    END IF;
  END IF;

  -- Otorgar sello
  INSERT INTO public.movimientos_sellos (local_id, tarjeta_id, pedido_id, delta, motivo)
  VALUES (NEW.local_id, v_tarjeta_id, v_pedido.id, 1, 'pago_confirmado');

  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER trigger_sello
  AFTER UPDATE OF estado ON public.pagos
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_sello();

-- ── SELLO: revertir al anular pedido ─────────────────────────
CREATE OR REPLACE FUNCTION public.handle_revertir_sello()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.estado_pedido = 'anulado' AND OLD.estado_pedido != 'anulado' THEN
    -- Marcar el movimiento de sello como revertido
    UPDATE public.movimientos_sellos
    SET delta = -1,
        motivo = 'anulacion_pedido'
    WHERE pedido_id = NEW.id AND delta = 1;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER trigger_revertir_sello
  AFTER UPDATE OF estado_pedido ON public.pedidos
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_revertir_sello();
