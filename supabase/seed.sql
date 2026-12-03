-- =============================================================
-- SEED DE DEMO · Brasa Andina
-- Correr DESPUÉS de todas las migraciones (0000-0007).
-- Los tokens de mesa son conocidos para el centro de demo.
-- Formato QR: /m/brasa-andina/demo-mesa-{N}
-- =============================================================
-- Esquema de IDs (todos UUID válidos, solo hex):
--   local:    a1b2c3d4-0001-0001-0001-000000000001
--   categoría: a1b2c3d4-ca70-0000-0000-00000000000N
--   producto:  a1b2c3d4-9d00-0001-0000-00000000000N
--   gmod:      a1b2c3d4-6d00-0001-0000-00000000000N
-- =============================================================

-- ── LOCAL ─────────────────────────────────────────────────────
INSERT INTO public.locales (
  id, slug, nombre, color_primario, color_acento,
  modo_cobro, iva_bps, tope_consumidor_final, abierto, es_demo
) VALUES (
  'a1b2c3d4-0001-0001-0001-000000000001',
  'brasa-andina',
  'Brasa Andina',
  '#A8261B',
  '#F2B705',
  'paga_antes',
  1500,
  5000,
  true,
  true
) ON CONFLICT (slug) DO NOTHING;

-- ── MESAS (12) ────────────────────────────────────────────────
-- URL cliente: /m/brasa-andina/demo-mesa-1  ...  /m/brasa-andina/demo-mesa-12
INSERT INTO public.mesas (local_id, numero, token_hash, activa)
SELECT
  'a1b2c3d4-0001-0001-0001-000000000001',
  n,
  encode(sha256(('demo-mesa-' || n)::bytea), 'hex'),
  true
FROM generate_series(1, 12) AS n
ON CONFLICT DO NOTHING;

-- ── CATEGORÍAS ────────────────────────────────────────────────
INSERT INTO public.categorias (id, local_id, nombre, orden) VALUES
  ('a1b2c3d4-ca70-0000-0000-000000000001', 'a1b2c3d4-0001-0001-0001-000000000001', 'Hamburguesas', 1),
  ('a1b2c3d4-ca70-0000-0000-000000000002', 'a1b2c3d4-0001-0001-0001-000000000001', 'Parrilla',     2),
  ('a1b2c3d4-ca70-0000-0000-000000000003', 'a1b2c3d4-0001-0001-0001-000000000001', 'Acompañantes', 3),
  ('a1b2c3d4-ca70-0000-0000-000000000004', 'a1b2c3d4-0001-0001-0001-000000000001', 'Bebidas',      4),
  ('a1b2c3d4-ca70-0000-0000-000000000005', 'a1b2c3d4-0001-0001-0001-000000000001', 'Postres',      5)
ON CONFLICT DO NOTHING;

-- ── PRODUCTOS ─────────────────────────────────────────────────
INSERT INTO public.productos (id, local_id, categoria_id, nombre, descripcion, precio_centavos, etiquetas, disponible, mas_pedido, orden) VALUES
-- Hamburguesas
('a1b2c3d4-9d00-0001-0000-000000000001', 'a1b2c3d4-0001-0001-0001-000000000001', 'a1b2c3d4-ca70-0000-0000-000000000001',
 'Clásica', 'Carne de res, lechuga, tomate, cebolla y salsa de la casa', 450, '{}', true, true, 1),
('a1b2c3d4-9d00-0001-0000-000000000002', 'a1b2c3d4-0001-0001-0001-000000000001', 'a1b2c3d4-ca70-0000-0000-000000000001',
 'Doble queso', 'Doble carne, doble queso cheddar', 625, '{}', true, true, 2),
('a1b2c3d4-9d00-0001-0000-000000000003', 'a1b2c3d4-0001-0001-0001-000000000001', 'a1b2c3d4-ca70-0000-0000-000000000001',
 'Andina con queso fresco', 'Carne de res, queso fresco serrano, aguacate y ají criollo', 575, '{}', true, true, 3),
('a1b2c3d4-9d00-0001-0000-000000000004', 'a1b2c3d4-0001-0001-0001-000000000001', 'a1b2c3d4-ca70-0000-0000-000000000001',
 'De lenteja', 'Medallón de lenteja, lechuga, tomate y salsa de tahini', 475, '{"vegetariano"}', false, false, 4),
-- Parrilla
('a1b2c3d4-9d00-0001-0000-000000000005', 'a1b2c3d4-0001-0001-0001-000000000001', 'a1b2c3d4-ca70-0000-0000-000000000002',
 'Costillas BBQ', 'Costillas de cerdo ahumadas 8 h con salsa BBQ de la casa', 890, '{}', true, false, 1),
('a1b2c3d4-9d00-0001-0000-000000000006', 'a1b2c3d4-0001-0001-0001-000000000001', 'a1b2c3d4-ca70-0000-0000-000000000002',
 'Pollo a la brasa', 'Medio pollo marinado en especias andinas, con papas y ensalada', 650, '{}', true, false, 2),
('a1b2c3d4-9d00-0001-0000-000000000007', 'a1b2c3d4-0001-0001-0001-000000000001', 'a1b2c3d4-ca70-0000-0000-000000000002',
 'Parrillada para dos', 'Costilla, pollo, chorizo, papas fritas y yuca', 1750, '{}', true, false, 3),
-- Acompañantes
('a1b2c3d4-9d00-0001-0000-000000000008', 'a1b2c3d4-0001-0001-0001-000000000001', 'a1b2c3d4-ca70-0000-0000-000000000003',
 'Papas fritas', '', 175, '{"vegetariano"}', true, false, 1),
('a1b2c3d4-9d00-0001-0000-000000000009', 'a1b2c3d4-0001-0001-0001-000000000001', 'a1b2c3d4-ca70-0000-0000-000000000003',
 'Yuca frita', '', 200, '{"vegetariano"}', true, false, 2),
('a1b2c3d4-9d00-0001-0000-00000000000a', 'a1b2c3d4-0001-0001-0001-000000000001', 'a1b2c3d4-ca70-0000-0000-000000000003',
 'Ensalada', '', 225, '{"vegetariano"}', true, false, 3),
-- Bebidas
('a1b2c3d4-9d00-0001-0000-00000000000b', 'a1b2c3d4-0001-0001-0001-000000000001', 'a1b2c3d4-ca70-0000-0000-000000000004',
 'Limonada', '', 175, '{"vegetariano"}', true, true, 1),
('a1b2c3d4-9d00-0001-0000-00000000000c', 'a1b2c3d4-0001-0001-0001-000000000001', 'a1b2c3d4-ca70-0000-0000-000000000004',
 'Jugo de mora', '', 200, '{"vegetariano"}', true, false, 2),
('a1b2c3d4-9d00-0001-0000-00000000000d', 'a1b2c3d4-0001-0001-0001-000000000001', 'a1b2c3d4-ca70-0000-0000-000000000004',
 'Gaseosa', '', 125, '{}', true, false, 3),
('a1b2c3d4-9d00-0001-0000-00000000000e', 'a1b2c3d4-0001-0001-0001-000000000001', 'a1b2c3d4-ca70-0000-0000-000000000004',
 'Agua', '', 90, '{}', true, false, 4),
-- Postres
('a1b2c3d4-9d00-0001-0000-00000000000f', 'a1b2c3d4-0001-0001-0001-000000000001', 'a1b2c3d4-ca70-0000-0000-000000000005',
 'Helado de paila', '', 225, '{"vegetariano"}', true, false, 1),
('a1b2c3d4-9d00-0001-0000-000000000010', 'a1b2c3d4-0001-0001-0001-000000000001', 'a1b2c3d4-ca70-0000-0000-000000000005',
 'Tres leches', '', 275, '{"vegetariano"}', true, false, 2)
ON CONFLICT DO NOTHING;

-- ── MODIFICADORES: Clásica ────────────────────────────────────
INSERT INTO public.grupos_modificadores (id, local_id, producto_id, nombre, min, max, obligatorio) VALUES
('a1b2c3d4-6d00-0001-0000-000000000001', 'a1b2c3d4-0001-0001-0001-000000000001', 'a1b2c3d4-9d00-0001-0000-000000000001', 'Término de la carne', 1, 1, true),
('a1b2c3d4-6d00-0001-0000-000000000002', 'a1b2c3d4-0001-0001-0001-000000000001', 'a1b2c3d4-9d00-0001-0000-000000000001', 'Extras',              0, 2, false),
('a1b2c3d4-6d00-0001-0000-000000000003', 'a1b2c3d4-0001-0001-0001-000000000001', 'a1b2c3d4-9d00-0001-0000-000000000001', 'Sin ingredientes',    0, 2, false),
('a1b2c3d4-6d00-0001-0000-000000000004', 'a1b2c3d4-0001-0001-0001-000000000001', 'a1b2c3d4-9d00-0001-0000-000000000001', 'Salsas',              0, 2, false)
ON CONFLICT DO NOTHING;

INSERT INTO public.modificadores (local_id, grupo_id, nombre, extra_centavos) VALUES
-- Término
('a1b2c3d4-0001-0001-0001-000000000001', 'a1b2c3d4-6d00-0001-0000-000000000001', 'Término medio', 0),
('a1b2c3d4-0001-0001-0001-000000000001', 'a1b2c3d4-6d00-0001-0000-000000000001', 'Tres cuartos',  0),
('a1b2c3d4-0001-0001-0001-000000000001', 'a1b2c3d4-6d00-0001-0000-000000000001', 'Bien cocido',   0),
-- Extras
('a1b2c3d4-0001-0001-0001-000000000001', 'a1b2c3d4-6d00-0001-0000-000000000002', 'Extra queso',  75),
('a1b2c3d4-0001-0001-0001-000000000001', 'a1b2c3d4-6d00-0001-0000-000000000002', 'Extra tocino', 100),
-- Sin ingredientes
('a1b2c3d4-0001-0001-0001-000000000001', 'a1b2c3d4-6d00-0001-0000-000000000003', 'Sin cebolla', 0),
('a1b2c3d4-0001-0001-0001-000000000001', 'a1b2c3d4-6d00-0001-0000-000000000003', 'Sin tomate',  0),
-- Salsas
('a1b2c3d4-0001-0001-0001-000000000001', 'a1b2c3d4-6d00-0001-0000-000000000004', 'BBQ',        0),
('a1b2c3d4-0001-0001-0001-000000000001', 'a1b2c3d4-6d00-0001-0000-000000000004', 'Mayonesa',   0),
('a1b2c3d4-0001-0001-0001-000000000001', 'a1b2c3d4-6d00-0001-0000-000000000004', 'Ají criollo', 0)
ON CONFLICT DO NOTHING;
