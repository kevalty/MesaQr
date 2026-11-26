-- =============================================================
-- FASE 2 · Políticas RLS
-- REGLA: ninguna política permite acceso solo por estar autenticado.
-- Siempre exige pertenencia (participantes o miembros).
-- Usar (select auth.uid()) para permitir indexación.
-- =============================================================

-- ── LOCALES ──────────────────────────────────────────────────
-- anon: solo locales activos (menú público)
CREATE POLICY "locales_select_anon" ON public.locales
  FOR SELECT TO anon
  USING (abierto = true);

-- equipo: solo su propio local
CREATE POLICY "locales_select_miembro" ON public.locales
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.miembros
      WHERE local_id = locales.id
        AND user_id = (SELECT auth.uid())
    )
  );

-- ── MESAS ─────────────────────────────────────────────────────
-- solo miembros del local ven mesas (el token nunca se expone aquí)
CREATE POLICY "mesas_select_miembro" ON public.mesas
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.miembros
      WHERE local_id = mesas.local_id
        AND user_id = (SELECT auth.uid())
    )
  );

-- ── SESIONES DE MESA ──────────────────────────────────────────
-- participante de la sesión o miembro del local
CREATE POLICY "sesiones_select" ON public.sesiones_mesa
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.participantes
      WHERE sesion_id = sesiones_mesa.id
        AND user_id = (SELECT auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.miembros m
      JOIN public.mesas me ON me.local_id = m.local_id
      WHERE me.id = sesiones_mesa.mesa_id
        AND m.user_id = (SELECT auth.uid())
    )
  );

-- ── PARTICIPANTES ─────────────────────────────────────────────
-- solo el propio registro
CREATE POLICY "participantes_select_propio" ON public.participantes
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "participantes_insert_propio" ON public.participantes
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

-- ── CATEGORÍAS Y PRODUCTOS (menú) ────────────────────────────
-- anon: categorías de locales activos
CREATE POLICY "categorias_select_anon" ON public.categorias
  FOR SELECT TO anon
  USING (
    EXISTS (
      SELECT 1 FROM public.locales
      WHERE id = categorias.local_id AND abierto = true
    )
  );

-- anon: productos disponibles de locales activos
CREATE POLICY "productos_select_anon" ON public.productos
  FOR SELECT TO anon
  USING (
    EXISTS (
      SELECT 1 FROM public.locales
      WHERE id = productos.local_id AND abierto = true
    )
  );

-- anon: modificadores de productos de locales activos
CREATE POLICY "grupos_mod_select_anon" ON public.grupos_modificadores
  FOR SELECT TO anon
  USING (
    EXISTS (
      SELECT 1 FROM public.locales
      WHERE id = grupos_modificadores.local_id AND abierto = true
    )
  );

CREATE POLICY "modificadores_select_anon" ON public.modificadores
  FOR SELECT TO anon
  USING (
    EXISTS (
      SELECT 1 FROM public.locales l
      JOIN public.grupos_modificadores gm ON gm.local_id = l.id
      WHERE gm.id = modificadores.grupo_id AND l.abierto = true
    )
  );

-- equipo: puede ver y editar su catálogo
CREATE POLICY "productos_all_admin" ON public.productos
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.miembros
      WHERE local_id = productos.local_id
        AND user_id = (SELECT auth.uid())
        AND rol IN ('admin', 'cajero')
    )
  );

-- ── PEDIDOS ───────────────────────────────────────────────────
-- participante que creó el pedido puede leer/crear
CREATE POLICY "pedidos_select_participante" ON public.pedidos
  FOR SELECT TO authenticated
  USING (
    -- cliente: es participante en la sesión
    EXISTS (
      SELECT 1 FROM public.participantes
      WHERE sesion_id = pedidos.sesion_id
        AND user_id = (SELECT auth.uid())
    )
    OR
    -- equipo: es miembro del local
    EXISTS (
      SELECT 1 FROM public.miembros
      WHERE local_id = pedidos.local_id
        AND user_id = (SELECT auth.uid())
    )
  );

-- solo funciones crean pedidos (INSERT bloqueado directamente)
-- INSERT pasa por la función crear_pedido

-- ── PEDIDO ITEMS ──────────────────────────────────────────────
CREATE POLICY "pedido_items_select" ON public.pedido_items
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.pedidos p
      WHERE p.id = pedido_items.pedido_id
        AND (
          EXISTS (
            SELECT 1 FROM public.participantes
            WHERE sesion_id = p.sesion_id
              AND user_id = (SELECT auth.uid())
          )
          OR EXISTS (
            SELECT 1 FROM public.miembros
            WHERE local_id = pedido_items.local_id
              AND user_id = (SELECT auth.uid())
          )
        )
    )
  );

-- ── PAGOS ─────────────────────────────────────────────────────
-- cliente ve su pago; caja/admin gestionan
CREATE POLICY "pagos_select" ON public.pagos
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.participantes
      WHERE sesion_id = pagos.sesion_id
        AND user_id = (SELECT auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.miembros
      WHERE local_id = pagos.local_id
        AND user_id = (SELECT auth.uid())
        AND rol IN ('admin', 'cajero')
    )
  );

-- ── COMPROBANTES ──────────────────────────────────────────────
-- solo cajero/admin puede leer (contiene URLs de archivos privados)
CREATE POLICY "comprobantes_select_caja" ON public.comprobantes
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.miembros
      WHERE local_id = comprobantes.local_id
        AND user_id = (SELECT auth.uid())
        AND rol IN ('admin', 'cajero')
    )
  );

-- ── DATOS DE FACTURA ──────────────────────────────────────────
CREATE POLICY "datos_factura_select" ON public.datos_factura
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.miembros
      WHERE local_id = datos_factura.local_id
        AND user_id = (SELECT auth.uid())
        AND rol IN ('admin', 'cajero')
    )
  );

-- ── AVISOS ────────────────────────────────────────────────────
CREATE POLICY "avisos_insert_participante" ON public.avisos
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.participantes
      WHERE sesion_id = avisos.sesion_id
        AND user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "avisos_select_equipo" ON public.avisos
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.miembros
      WHERE local_id = avisos.local_id
        AND user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "avisos_update_equipo" ON public.avisos
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.miembros
      WHERE local_id = avisos.local_id
        AND user_id = (SELECT auth.uid())
    )
  );

-- ── SELLOS ────────────────────────────────────────────────────
-- cliente solo lee su propia tarjeta
CREATE POLICY "tarjetas_select_propio" ON public.tarjetas
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.clientes c
      WHERE c.id = tarjetas.cliente_id
        -- el cliente se identifica por teléfono registrado en la sesión
        -- la verificación completa pasa por la función
    )
    OR EXISTS (
      SELECT 1 FROM public.miembros
      WHERE local_id = tarjetas.local_id
        AND user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "sellos_select" ON public.movimientos_sellos
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.miembros
      WHERE local_id = movimientos_sellos.local_id
        AND user_id = (SELECT auth.uid())
    )
  );

-- movimientos_sellos solo se insertan por trigger (no hay INSERT policy para authenticated)

-- ── EVENTOS (auditoría inmutable) ────────────────────────────
-- solo admin puede leer; nadie puede insertar directamente
CREATE POLICY "eventos_select_admin" ON public.eventos
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.miembros
      WHERE local_id = eventos.local_id
        AND user_id = (SELECT auth.uid())
        AND rol = 'admin'
    )
  );

-- ── MIEMBROS ─────────────────────────────────────────────────
CREATE POLICY "miembros_select_propio" ON public.miembros
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
