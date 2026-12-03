-- Los usuarios anónimos (signInAnonymously) tienen rol 'authenticated', no 'anon'.
-- Las políticas de menú solo cubrían 'anon', causando 404 al recargar con cookie.
-- Este parche duplica las políticas de lectura pública para 'authenticated'.

CREATE POLICY "locales_select_authenticated_menu" ON public.locales
  FOR SELECT TO authenticated
  USING (abierto = true);

CREATE POLICY "categorias_select_authenticated" ON public.categorias
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.locales WHERE id = categorias.local_id AND abierto = true));

CREATE POLICY "productos_select_authenticated" ON public.productos
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.locales WHERE id = productos.local_id AND abierto = true));

CREATE POLICY "grupos_mod_select_authenticated" ON public.grupos_modificadores
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.locales WHERE id = grupos_modificadores.local_id AND abierto = true));

CREATE POLICY "modificadores_select_authenticated" ON public.modificadores
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.locales l
    JOIN public.grupos_modificadores gm ON gm.local_id = l.id
    WHERE gm.id = modificadores.grupo_id AND l.abierto = true
  ));
