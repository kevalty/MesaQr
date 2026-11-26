-- =============================================================
-- FASE 2 · Storage y Realtime
-- =============================================================

-- ── STORAGE: bucket privado de comprobantes ──────────────────
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'comprobantes',
  'comprobantes',
  false,         -- privado: las URLs requieren firma
  5242880,       -- 5 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
ON CONFLICT (id) DO NOTHING;

-- Solo el dueño del pedido puede subir (sube directo al bucket)
CREATE POLICY "comprobantes_insert_dueno" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'comprobantes'
    AND EXISTS (
      SELECT 1 FROM public.pagos pg
      JOIN public.pago_pedidos pp ON pp.pago_id = pg.id
      JOIN public.pedidos p ON p.id = pp.pedido_id
      JOIN public.participantes pa ON pa.sesion_id = p.sesion_id
      WHERE pg.local_id::text = (string_to_array(name, '/'))[1]
        AND p.id::text = (string_to_array(name, '/'))[2]
        AND pa.user_id = (SELECT auth.uid())
    )
  );

-- Caja/admin puede leer (via URL firmada generada en el servidor)
CREATE POLICY "comprobantes_select_caja" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'comprobantes'
    AND EXISTS (
      SELECT 1 FROM public.miembros
      WHERE local_id::text = (string_to_array(name, '/'))[1]
        AND user_id = (SELECT auth.uid())
        AND rol IN ('cajero', 'admin')
    )
  );

-- =============================================================
-- REALTIME: políticas en realtime.messages
-- Canales: local:{id}:caja, local:{id}:cocina, pedido:{id}, menu:{local_id}
-- =============================================================

-- Equipo (caja/cocina): puede escuchar canales del local
CREATE POLICY "realtime_equipo" ON realtime.messages
  FOR SELECT TO authenticated
  USING (
    -- canal local:{id}:caja o local:{id}:cocina
    (realtime.topic() ~ '^local:[0-9a-f-]+:(caja|cocina)$'
     AND EXISTS (
       SELECT 1 FROM public.miembros
       WHERE local_id::text = split_part(realtime.topic(), ':', 2)
         AND user_id = (SELECT auth.uid())
     ))
    OR
    -- canal pedido:{id}: participante o miembro
    (realtime.topic() ~ '^pedido:[0-9a-f-]+$'
     AND (
       EXISTS (
         SELECT 1 FROM public.pedidos p
         JOIN public.participantes pa ON pa.sesion_id = p.sesion_id
         WHERE p.id::text = split_part(realtime.topic(), ':', 2)
           AND pa.user_id = (SELECT auth.uid())
       )
       OR EXISTS (
         SELECT 1 FROM public.pedidos p
         JOIN public.miembros m ON m.local_id = p.local_id
         WHERE p.id::text = split_part(realtime.topic(), ':', 2)
           AND m.user_id = (SELECT auth.uid())
       )
     ))
  );

-- Menú: anon puede escuchar cambios de menú de locales activos
CREATE POLICY "realtime_menu_anon" ON realtime.messages
  FOR SELECT TO anon
  USING (
    realtime.topic() ~ '^menu:[0-9a-f-]+$'
    AND EXISTS (
      SELECT 1 FROM public.locales
      WHERE id::text = split_part(realtime.topic(), ':', 2)
        AND abierto = true
    )
  );
