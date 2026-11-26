-- Fase 2 completará RLS, políticas y funciones.
-- Este archivo crea el esquema base para correrlo manualmente en el dashboard.

-- Habilitar extensión para UUIDs
create extension if not exists "pgcrypto";

-- ============================================================
-- LOCALES
-- ============================================================
create table public.locales (
  id              uuid primary key default gen_random_uuid(),
  slug            text unique not null,
  nombre          text not null,
  color_primario  text not null default '#A8261B',
  color_acento    text not null default '#F2B705',
  logo_url        text,
  portada_url     text,
  modo_cobro      text not null default 'paga_antes' check (modo_cobro in ('paga_antes','cuenta_abierta')),
  iva_bps         int not null default 1500 check (iva_bps >= 0),
  tope_consumidor_final int not null default 5000, -- centavos
  abierto         boolean not null default true,
  es_demo         boolean not null default false,
  creado_en       timestamptz not null default now()
);

-- ============================================================
-- MIEMBROS DEL EQUIPO
-- ============================================================
create table public.miembros (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null references auth.users(id) on delete cascade,
  local_id  uuid not null references public.locales(id) on delete cascade,
  rol       text not null check (rol in ('admin','cajero','cocina','mesero')),
  creado_en timestamptz not null default now(),
  unique(user_id, local_id)
);

-- ============================================================
-- MESAS
-- ============================================================
create table public.mesas (
  id          uuid primary key default gen_random_uuid(),
  local_id    uuid not null references public.locales(id) on delete cascade,
  numero      int not null check (numero > 0),
  token_hash  text unique not null, -- sha256 del token real, nunca el token
  activa      boolean not null default true,
  creado_en   timestamptz not null default now(),
  unique(local_id, numero)
);

-- ============================================================
-- SESIONES DE MESA
-- ============================================================
create table public.sesiones_mesa (
  id         uuid primary key default gen_random_uuid(),
  mesa_id    uuid not null references public.mesas(id) on delete cascade,
  estado     text not null default 'abierta' check (estado in ('abierta','cerrada')),
  codigo     text,
  expira_en  timestamptz,
  creado_en  timestamptz not null default now()
);

-- ============================================================
-- PARTICIPANTES (comensales anónimos en una sesión)
-- ============================================================
create table public.participantes (
  id          uuid primary key default gen_random_uuid(),
  sesion_id   uuid not null references public.sesiones_mesa(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  nombre      text,
  creado_en   timestamptz not null default now(),
  unique(sesion_id, user_id)
);

-- ============================================================
-- CATÁLOGO
-- ============================================================
create table public.categorias (
  id        uuid primary key default gen_random_uuid(),
  local_id  uuid not null references public.locales(id) on delete cascade,
  nombre    text not null,
  orden     int not null default 0,
  horario   jsonb, -- {desde: "HH:MM", hasta: "HH:MM"} opcional
  creado_en timestamptz not null default now()
);

create table public.productos (
  id              uuid primary key default gen_random_uuid(),
  local_id        uuid not null references public.locales(id) on delete cascade,
  categoria_id    uuid not null references public.categorias(id) on delete cascade,
  nombre          text not null,
  descripcion     text,
  precio_centavos int not null check (precio_centavos >= 0),
  foto_url        text,
  etiquetas       text[] not null default '{}', -- ['vegetariano','picante',...]
  disponible      boolean not null default true,
  mas_pedido      boolean not null default false,
  orden           int not null default 0,
  creado_en       timestamptz not null default now()
);

create table public.grupos_modificadores (
  id         uuid primary key default gen_random_uuid(),
  local_id   uuid not null references public.locales(id) on delete cascade,
  producto_id uuid not null references public.productos(id) on delete cascade,
  nombre     text not null,
  min        int not null default 0,
  max        int not null default 1,
  obligatorio boolean not null default false,
  creado_en  timestamptz not null default now()
);

create table public.modificadores (
  id               uuid primary key default gen_random_uuid(),
  local_id         uuid not null references public.locales(id) on delete cascade,
  grupo_id         uuid not null references public.grupos_modificadores(id) on delete cascade,
  nombre           text not null,
  extra_centavos   int not null default 0 check (extra_centavos >= 0),
  disponible       boolean not null default true,
  creado_en        timestamptz not null default now()
);

-- ============================================================
-- PEDIDOS
-- ============================================================
create table public.pedidos (
  id                  uuid primary key default gen_random_uuid(),
  local_id            uuid not null references public.locales(id) on delete cascade,
  sesion_id           uuid references public.sesiones_mesa(id) on delete set null,
  creado_por          uuid references auth.users(id) on delete set null,
  canal               text not null default 'mesa' check (canal in ('mesa','mesero','domicilio')),
  codigo_corto        text not null,          -- ej. A-27
  estado_pedido       text not null default 'enviado'
                        check (estado_pedido in ('enviado','confirmado','en_preparacion','listo','entregado','anulado')),
  estado_pago         text not null default 'pendiente'
                        check (estado_pago in ('pendiente','en_revision','pagado','rechazado')),
  total_centavos      int not null check (total_centavos >= 0),
  motivo_anulacion    text,
  version             int not null default 1,
  clave_idempotencia  text unique not null,
  creado_en           timestamptz not null default now()
);

create table public.pedido_items (
  id                  uuid primary key default gen_random_uuid(),
  local_id            uuid not null references public.locales(id) on delete cascade,
  pedido_id           uuid not null references public.pedidos(id) on delete cascade,
  producto_id         uuid references public.productos(id) on delete set null,
  nombre_snapshot     text not null,          -- copia del momento
  precio_snapshot     int not null check (precio_snapshot >= 0),
  cantidad            int not null check (cantidad between 1 and 50),
  modificadores_json  jsonb not null default '[]',
  nota                text check (char_length(nota) <= 140),
  creado_en           timestamptz not null default now()
);

-- ============================================================
-- PAGOS
-- ============================================================
create table public.pagos (
  id             uuid primary key default gen_random_uuid(),
  local_id       uuid not null references public.locales(id) on delete cascade,
  sesion_id      uuid references public.sesiones_mesa(id) on delete set null,
  metodo         text not null check (metodo in ('efectivo','tarjeta','transferencia','deuna')),
  monto_centavos int not null check (monto_centavos >= 0),
  estado         text not null default 'pendiente'
                   check (estado in ('pendiente','en_revision','pagado','rechazado')),
  confirmado_por uuid references auth.users(id) on delete set null,
  creado_en      timestamptz not null default now()
);

create table public.pago_pedidos (
  pago_id   uuid not null references public.pagos(id) on delete cascade,
  pedido_id uuid not null references public.pedidos(id) on delete cascade,
  primary key (pago_id, pedido_id)
);

create table public.comprobantes (
  id          uuid primary key default gen_random_uuid(),
  local_id    uuid not null references public.locales(id) on delete cascade,
  pago_id     uuid not null references public.pagos(id) on delete cascade,
  ruta        text not null,
  sha256      text not null,
  bytes       int not null check (bytes > 0),
  subido_por  uuid references auth.users(id) on delete set null,
  creado_en   timestamptz not null default now()
);

-- ============================================================
-- DATOS DE FACTURA
-- ============================================================
create table public.datos_factura (
  id           uuid primary key default gen_random_uuid(),
  local_id     uuid not null references public.locales(id) on delete cascade,
  pago_id      uuid not null references public.pagos(id) on delete cascade,
  tipo_id      text not null check (tipo_id in ('cedula','ruc','pasaporte')),
  numero_id    text not null,
  razon_social text not null,
  correo       text,
  direccion    text,
  codigo_qr    text unique not null,
  facturado_en timestamptz,
  creado_en    timestamptz not null default now()
);

-- ============================================================
-- AVISOS (mesero, cuenta, etc.)
-- ============================================================
create table public.avisos (
  id           uuid primary key default gen_random_uuid(),
  local_id     uuid not null references public.locales(id) on delete cascade,
  sesion_id    uuid not null references public.sesiones_mesa(id) on delete cascade,
  tipo         text not null check (tipo in ('llamar_mesero','pedir_cuenta','otro')),
  atendido_por uuid references auth.users(id) on delete set null,
  atendido_en  timestamptz,
  creado_en    timestamptz not null default now()
);

-- ============================================================
-- CLIENTES (sellos)
-- ============================================================
create table public.clientes (
  id                  uuid primary key default gen_random_uuid(),
  local_id            uuid not null references public.locales(id) on delete cascade,
  telefono            text not null,
  nombre              text,
  consentimiento_promos boolean not null default false,
  consentido_en       timestamptz,
  creado_en           timestamptz not null default now(),
  unique(local_id, telefono)
);

create table public.tarjetas (
  id         uuid primary key default gen_random_uuid(),
  local_id   uuid not null references public.locales(id) on delete cascade,
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  creado_en  timestamptz not null default now(),
  unique(local_id, cliente_id)
);

create table public.movimientos_sellos (
  id         uuid primary key default gen_random_uuid(),
  local_id   uuid not null references public.locales(id) on delete cascade,
  tarjeta_id uuid not null references public.tarjetas(id) on delete cascade,
  pedido_id  uuid references public.pedidos(id) on delete set null,
  delta      int not null,  -- +1 o -1 (revocación)
  motivo     text not null,
  creado_en  timestamptz not null default now()
);

-- ============================================================
-- EVENTOS (auditoría inmutable)
-- ============================================================
create table public.eventos (
  id        uuid primary key default gen_random_uuid(),
  local_id  uuid references public.locales(id) on delete set null,
  actor     uuid references auth.users(id) on delete set null,
  accion    text not null,
  entidad   text not null,
  entidad_id uuid,
  antes     jsonb,
  despues   jsonb,
  creado_en timestamptz not null default now()
);

-- ============================================================
-- ÍNDICES
-- ============================================================
create index on public.pedidos(local_id, estado_pedido);
create index on public.pedidos(sesion_id);
create index on public.pedido_items(pedido_id);
create index on public.pagos(local_id, estado);
create index on public.mesas(local_id);
create index on public.productos(local_id, disponible);
create index on public.movimientos_sellos(tarjeta_id);
create index on public.eventos(local_id, creado_en);
