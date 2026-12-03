-- BUG-25: los pagos en efectivo y tarjeta no sumaban sellos.
-- cobrar_pedido inserta el pago ya "pagado" y el trigger solo escuchaba UPDATE.
-- Además, el sello ahora va a quien hizo el pedido, no a cualquier participante.

create or replace function public.handle_sello()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_pedido     public.pedidos;
  v_es_demo    boolean;
  v_tarjeta_id uuid;
begin
  if new.estado <> 'pagado' then
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if old.estado = 'pagado' then
      return new;
    end if;
  end if;

  select p.* into v_pedido
  from public.pago_pedidos pp
  join public.pedidos p on p.id = pp.pedido_id
  where pp.pago_id = new.id
  limit 1;

  if not found then
    return new;
  end if;

  -- Tarjeta de quien creó el pedido
  select t.id into v_tarjeta_id
  from public.clientes c
  join public.tarjetas t on t.cliente_id = c.id and t.local_id = new.local_id
  where c.user_id = v_pedido.creado_por
    and c.local_id = new.local_id
  limit 1;

  if v_tarjeta_id is null then
    return new;
  end if;

  -- Un pedido no suma dos veces
  if exists (
    select 1 from public.movimientos_sellos
    where pedido_id = v_pedido.id and delta > 0
  ) then
    return new;
  end if;

  -- Fuera de demo: máximo 1 sello por tarjeta cada 24 horas
  select es_demo into v_es_demo from public.locales where id = new.local_id;

  if not v_es_demo and exists (
    select 1 from public.movimientos_sellos
    where tarjeta_id = v_tarjeta_id
      and delta > 0
      and creado_en > now() - interval '24 hours'
  ) then
    return new;
  end if;

  insert into public.movimientos_sellos (local_id, tarjeta_id, pedido_id, delta, motivo)
  values (new.local_id, v_tarjeta_id, v_pedido.id, 1, 'pago_confirmado');

  return new;
end;
$$;

-- Pagos que nacen "pagados" (efectivo y tarjeta). Se ejecuta al final de la
-- transacción, cuando pago_pedidos ya existe. El trigger de UPDATE se mantiene.
drop trigger if exists trigger_sello_insert on public.pagos;

create constraint trigger trigger_sello_insert
  after insert on public.pagos
  deferrable initially deferred
  for each row
  execute function public.handle_sello();