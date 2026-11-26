-- =============================================================
-- SEED DE DEMO · Brasa Andina
-- Correr DESPUÉS de todas las migraciones (0000-0005).
-- Los tokens de mesa son conocidos para el centro de demo.
-- Formato QR: /m/brasa-andina/demo-mesa-{N}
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
-- Token: encode(sha256('demo-mesa-N'::bytea), 'hex')
-- Precalculados para los tokens demo-mesa-1 ... demo-mesa-12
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
  ('cat-0001-0000-0000-0000-000000000001', 'a1b2c3d4-0001-0001-0001-000000000001', 'Hamburguesas', 1),
  ('cat-0001-0000-0000-0000-000000000002', 'a1b2c3d4-0001-0001-0001-000000000001', 'Parrilla',     2),
  ('cat-0001-0000-0000-0000-000000000003', 'a1b2c3d4-0001-0001-0001-000000000001', 'Acompañantes', 3),
  ('cat-0001-0000-0000-0000-000000000004', 'a1b2c3d4-0001-0001-0001-000000000001', 'Bebidas',      4),
  ('cat-0001-0000-0000-0000-000000000005', 'a1b2c3d4-0001-0001-0001-000000000001', 'Postres',      5)
ON CONFLICT DO NOTHING;

-- ── PRODUCTOS ─────────────────────────────────────────────────
INSERT INTO public.productos (id, local_id, categoria_id, nombre, descripcion, precio_centavos, etiquetas, disponible, mas_pedido, orden) VALUES
-- Hamburguesas
('prod-0001-0000-0001', 'a1b2c3d4-0001-0001-0001-000000000001', 'cat-0001-0000-0000-0000-000000000001',
 'Clásica', 'Carne de res, lechuga, tomate, cebolla y salsa de la casa', 450, '{}', true, true, 1),
('prod-0001-0000-0002', 'a1b2c3d4-0001-0001-0001-000000000001', 'cat-0001-0000-0000-0000-000000000001',
 'Doble queso', 'Doble carne, doble queso cheddar', 625, '{}', true, true, 2),
('prod-0001-0000-0003', 'a1b2c3d4-0001-0001-0001-000000000001', 'cat-0001-0000-0000-0000-000000000001',
 'Andina con queso fresco', 'Carne de res, queso fresco serrano, aguacate y ají criollo', 575, '{}', true, true, 3),
('prod-0001-0000-0004', 'a1b2c3d4-0001-0001-0001-000000000001', 'cat-0001-0000-0000-0000-000000000001',
 'De lenteja', 'Medallón de lenteja, lechuga, tomate y salsa de tahini', 475, '{"vegetariano"}', false, false, 4),
-- Parrilla
('prod-0001-0000-0005', 'a1b2c3d4-0001-0001-0001-000000000001', 'cat-0001-0000-0000-0000-000000000002',
 'Costillas BBQ', 'Costillas de cerdo ahumadas 8 h con salsa BBQ de la casa', 890, '{}', true, false, 1),
('prod-0001-0000-0006', 'a1b2c3d4-0001-0001-0001-000000000001', 'cat-0001-0000-0000-0000-000000000002',
 'Pollo a la brasa', 'Medio pollo marinado en especias andinas, con papas y ensalada', 650, '{}', true, false, 2),
('prod-0001-0000-0007', 'a1b2c3d4-0001-0001-0001-000000000001', 'cat-0001-0000-0000-0000-000000000002',
 'Parrillada para dos', 'Costilla, pollo, chorizo, papas fritas y yuca', 1750, '{}', true, false, 3),
-- Acompañantes
('prod-0001-0000-0008', 'a1b2c3d4-0001-0001-0001-000000000001', 'cat-0001-0000-0000-0000-000000000003',
 'Papas fritas', '', 175, '{"vegetariano"}', true, false, 1),
('prod-0001-0000-0009', 'a1b2c3d4-0001-0001-0001-000000000001', 'cat-0001-0000-0000-0000-000000000003',
 'Yuca frita', '', 200, '{"vegetariano"}', true, false, 2),
('prod-0001-0000-0010', 'a1b2c3d4-0001-0001-0001-000000000001', 'cat-0001-0000-0000-0000-000000000003',
 'Ensalada', '', 225, '{"vegetariano"}', true, false, 3),
-- Bebidas
('prod-0001-0000-0011', 'a1b2c3d4-0001-0001-0001-000000000001', 'cat-0001-0000-0000-0000-000000000004',
 'Limonada', '', 175, '{"vegetariano"}', true, true, 1),
('prod-0001-0000-0012', 'a1b2c3d4-0001-0001-0001-000000000001', 'cat-0001-0000-0000-0000-000000000004',
 'Jugo de mora', '', 200, '{"vegetariano"}', true, false, 2),
('prod-0001-0000-0013', 'a1b2c3d4-0001-0001-0001-000000000001', 'cat-0001-0000-0000-0000-000000000004',
 'Gaseosa', '', 125, '{}', true, false, 3),
('prod-0001-0000-0014', 'a1b2c3d4-0001-0001-0001-000000000001', 'cat-0001-0000-0000-0000-000000000004',
 'Agua', '', 90, '{}', true, false, 4),
-- Postres
('prod-0001-0000-0015', 'a1b2c3d4-0001-0001-0001-000000000001', 'cat-0001-0000-0000-0000-000000000005',
 'Helado de paila', '', 225, '{"vegetariano"}', true, false, 1),
('prod-0001-0000-0016', 'a1b2c3d4-0001-0001-0001-000000000001', 'cat-0001-0000-0000-0000-000000000005',
 'Tres leches', '', 275, '{"vegetariano"}', true, false, 2)
ON CONFLICT DO NOTHING;

-- ── MODIFICADORES: Clásica ────────────────────────────────────
INSERT INTO public.grupos_modificadores (id, local_id, producto_id, nombre, min, max, obligatorio) VALUES
('gmod-001', 'a1b2c3d4-0001-0001-0001-000000000001', 'prod-0001-0000-0001', 'Término de la carne', 1, 1, true),
('gmod-002', 'a1b2c3d4-0001-0001-0001-000000000001', 'prod-0001-0000-0001', 'Extras',              0, 2, false),
('gmod-003', 'a1b2c3d4-0001-0001-0001-000000000001', 'prod-0001-0000-0001', 'Sin ingredientes',    0, 2, false),
('gmod-004', 'a1b2c3d4-0001-0001-0001-000000000001', 'prod-0001-0000-0001', 'Salsas',              0, 2, false)
ON CONFLICT DO NOTHING;

INSERT INTO public.modificadores (local_id, grupo_id, nombre, extra_centavos) VALUES
-- Término
('a1b2c3d4-0001-0001-0001-000000000001', 'gmod-001', 'Término medio', 0),
('a1b2c3d4-0001-0001-0001-000000000001', 'gmod-001', 'Tres cuartos',  0),
('a1b2c3d4-0001-0001-0001-000000000001', 'gmod-001', 'Bien cocido',   0),
-- Extras
('a1b2c3d4-0001-0001-0001-000000000001', 'gmod-002', 'Extra queso',  75),
('a1b2c3d4-0001-0001-0001-000000000001', 'gmod-002', 'Extra tocino', 100),
-- Sin
('a1b2c3d4-0001-0001-0001-000000000001', 'gmod-003', 'Sin cebolla', 0),
('a1b2c3d4-0001-0001-0001-000000000001', 'gmod-003', 'Sin tomate',  0),
-- Salsas
('a1b2c3d4-0001-0001-0001-000000000001', 'gmod-004', 'BBQ',       0),
('a1b2c3d4-0001-0001-0001-000000000001', 'gmod-004', 'Mayonesa',  0),
('a1b2c3d4-0001-0001-0001-000000000001', 'gmod-004', 'Ají criollo', 0)
ON CONFLICT DO NOTHING;

-- =============================================================
-- INSTRUCCIÓN MANUAL:
-- 1. En Supabase Auth > Users, crea un usuario demo:
--    Email: cajero@demo.com   Contraseña: (la que pongas en DEMO_STAFF_PASSWORD)
--    Rol: cajero
-- 2. Copia su UUID y ejecuta:
--    INSERT INTO public.miembros (user_id, local_id, rol)
--    VALUES ('<UUID>', 'a1b2c3d4-0001-0001-0001-000000000001', 'cajero');
-- 3. Repite para cocina@demo.com con rol 'cocina'
-- =============================================================
