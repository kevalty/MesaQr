-- =============================================================
-- FASE 2 · RLS y GRANTS
-- Correr en Supabase SQL Editor después de 0000_init_schema.sql
-- =============================================================

-- Habilitar RLS en todas las tablas de negocio
ALTER TABLE public.locales              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.miembros             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mesas                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sesiones_mesa        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.participantes        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categorias           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.productos            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grupos_modificadores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modificadores        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pedidos              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pedido_items         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pagos                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pago_pedidos         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comprobantes         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.datos_factura        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.avisos               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clientes             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tarjetas             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.movimientos_sellos   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.eventos              ENABLE ROW LEVEL SECURITY;

-- =============================================================
-- GRANTS mínimos (desde 30-oct-2026 las tablas no se exponen sin GRANT)
-- anon: solo lectura de menú público
-- =============================================================
GRANT SELECT ON public.locales              TO anon;
GRANT SELECT ON public.categorias           TO anon;
GRANT SELECT ON public.productos            TO anon;
GRANT SELECT ON public.grupos_modificadores TO anon;
GRANT SELECT ON public.modificadores        TO anon;

-- authenticated: lo que necesita para su rol (acceso real controlado por RLS + funciones)
GRANT SELECT, INSERT, UPDATE ON public.sesiones_mesa        TO authenticated;
GRANT SELECT, INSERT         ON public.participantes        TO authenticated;
GRANT SELECT                 ON public.locales              TO authenticated;
GRANT SELECT                 ON public.mesas                TO authenticated;
GRANT SELECT                 ON public.categorias           TO authenticated;
GRANT SELECT                 ON public.productos            TO authenticated;
GRANT SELECT                 ON public.grupos_modificadores TO authenticated;
GRANT SELECT                 ON public.modificadores        TO authenticated;
GRANT SELECT, INSERT         ON public.pedidos              TO authenticated;
GRANT SELECT, INSERT         ON public.pedido_items         TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.pagos                TO authenticated;
GRANT SELECT, INSERT         ON public.pago_pedidos         TO authenticated;
GRANT SELECT, INSERT         ON public.comprobantes         TO authenticated;
GRANT SELECT, INSERT         ON public.datos_factura        TO authenticated;
GRANT SELECT, INSERT         ON public.avisos               TO authenticated;
GRANT SELECT, UPDATE         ON public.clientes             TO authenticated;
GRANT SELECT                 ON public.tarjetas             TO authenticated;
GRANT SELECT                 ON public.movimientos_sellos   TO authenticated;
GRANT SELECT                 ON public.miembros             TO authenticated;

-- service_role: acceso total para seed, reset y purga
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
