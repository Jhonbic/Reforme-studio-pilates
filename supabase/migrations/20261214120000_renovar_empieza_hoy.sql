-- =============================================================================
-- Renovar: por defecto empieza HOY, y se puede elegir (dic 2026, pedido del estudio)
--
-- Hasta aquí, renovar antes de que venciera el plan actual ponía el nuevo en
-- cola: empezaba el día después del vencimiento. Quien gastaba sus 4 clases
-- en una semana y volvía a comprar tenía que esperar al final del mes para
-- usar las nuevas.
--
-- Ahora quien cobra elige (4.º argumento, `p_al_acabar`):
--   · false (por defecto): empieza el día que se paga y dura su vigencia
--     desde ahí. El actual sigue vivo hasta su fecha, así que las dos
--     membresías se solapan y las clases se SUMAN;
--   · true: empieza el día después del último vencimiento (o hoy si ya
--     venció), como antes: para quien renueva a tiempo y aún tiene clases.
-- La pantalla sugiere «hoy» si no tiene plan vivo o ya gastó sus clases, y
-- «cuando acabe el actual» si todavía le quedan. Con las dos solapadas:
--   · al reservar, `membresia_para` gasta primero la que vence antes: lo que
--     le quedara del plan anterior se usa antes que lo nuevo;
--   · `saldo_clases` y la app (ficha, /mi-cuenta) ya suman las membresías que
--     cubren hoy;
--   · lo que quede del plan anterior al llegar su fecha se pierde, como
--     siempre (regla del estudio: lo que no se usa en sus 30 días).
--
-- La excepción sigue siendo la campaña de apertura con `inicio_membresias`:
-- sus membresías empiezan el día fijado.
-- =============================================================================


-- 1. Cobrar: hoy, o al acabar el actual ----------------------------------------
-- La misma función de `20261108150000_campana_planes`; cambia `v_inicio`.
-- Se borra la de 3 argumentos: con el default, una llamada con 3 sería
-- ambigua entre las dos. Las llamadas de 3 siguen valiendo (= hoy).
drop function registrar_membresia(uuid, uuid, metodo_pago);

create function registrar_membresia(
  p_cliente    uuid,
  p_plan       uuid,
  p_metodo     metodo_pago,
  p_al_acabar  boolean default false
)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_plan        planes%rowtype;
  v_precio      integer;
  v_ultimo      date;
  v_inicio      date;
  v_membresia   uuid;
  v_campana     uuid;
  v_inicio_c    date;
  v_excluidos   uuid[];
  v_pct         integer;
begin
  select * into v_plan from planes where id = p_plan;
  if not found then
    raise exception 'El plan no existe.' using errcode = 'P0002';
  end if;
  if not v_plan.se_vende then
    raise exception 'Ese plan ya no se vende.' using errcode = 'P0001';
  end if;
  if not exists (select 1 from clientes where id = p_cliente) then
    raise exception 'El cliente no existe.' using errcode = 'P0002';
  end if;

  v_precio := precio_vigente(v_plan);

  select e.campana_id, e.inicio_membresias, e.planes_excluidos
    into v_campana, v_inicio_c, v_excluidos
    from estado_campana(current_date) e;

  if v_campana is not null
     -- El plan entra en la campaña…
     and not (p_plan = any (v_excluidos))
     -- …y el cliente no ha tenido nunca un plan que entre en ella.
     and not exists (
       select 1 from membresias m
        where m.cliente_id = p_cliente and not (m.plan_id = any (v_excluidos))
     ) then
    perform pg_advisory_xact_lock(hashtextextended(v_campana::text, 0));
    -- Se vuelve a leer DESPUÉS del candado: lo de antes pudo cambiar.
    select e.tramo_pct into v_pct from estado_campana(current_date) e;
    if v_pct is not null then
      -- Sobre el precio de lista: no se suma al descuento propio del plan.
      v_precio := round(v_plan.precio * (100 - v_pct) / 100.0)::integer;
    end if;
  end if;

  -- Hoy, aunque tenga otro plan vigente (las clases se suman), salvo que se
  -- pida al acabar el actual.
  v_inicio := current_date;
  if p_al_acabar then
    select max(vencimiento) into v_ultimo from membresias where cliente_id = p_cliente;
    v_inicio := greatest(current_date, coalesce(v_ultimo + 1, current_date));
  end if;
  if v_pct is not null and v_inicio_c is not null then
    v_inicio := greatest(v_inicio, v_inicio_c);
  end if;

  insert into membresias (cliente_id, plan_id, inicio, vencimiento, importe,
                          clases_reformer, clases_mat, campana_id, campana_pct)
  values (p_cliente, p_plan, v_inicio, v_inicio + v_plan.vigencia_dias, v_precio,
          v_plan.clases_reformer, v_plan.clases_mat,
          case when v_pct is not null then v_campana end, v_pct)
  returning id into v_membresia;

  -- El plan entero, hoy. (`pagos.importe` es > 0: un plan gratis no lleva pago.)
  if v_precio > 0 then
    insert into pagos (cliente_id, membresia_id, metodo, fecha, importe)
    values (p_cliente, v_membresia, p_metodo, current_date, v_precio);
  end if;

  return v_membresia;
end $$;

revoke execute on function registrar_membresia(uuid, uuid, metodo_pago, boolean) from public, anon;
grant execute on function registrar_membresia(uuid, uuid, metodo_pago, boolean) to authenticated;


-- 2. «Pocas clases»: por CLIENTE, sumando sus membresías de hoy ---------------
-- Con dos membresías a la vez, contar cada una por separado sacaría en la
-- lista a quien acaba de renovar (le queda 1 del plan viejo y 4 del nuevo).
-- El plan y el vencimiento que se enseñan son los de la que vence más tarde.
create or replace function clientes_pocas_clases(p_max integer default 2)
returns table (
  cliente_id       uuid,
  nombre           text,
  telefono         text,
  plan             text,
  vencimiento      date,
  quedan_reformer  integer,
  quedan_mat       integer
)
language sql
stable
security definer
set search_path = public
as $$
  with vigentes as (
    select m.cliente_id,
           p.nombre as plan,
           m.vencimiento,
           greatest(m.clases_reformer - clases_usadas(m.id, 'Reformer'), 0) as qr,
           greatest(m.clases_mat      - clases_usadas(m.id, 'Mat'), 0)      as qm
    from membresias m
    join planes p on p.id = m.plan_id
    where current_date between m.inicio and m.vencimiento
  ),
  por_cliente as (
    select v.cliente_id,
           (array_agg(v.plan order by v.vencimiento desc))[1] as plan,
           max(v.vencimiento)                                 as vencimiento,
           sum(v.qr)::integer                                 as qr,
           sum(v.qm)::integer                                 as qm
    from vigentes v
    group by v.cliente_id
  )
  select c.id, c.nombre, c.telefono, v.plan, v.vencimiento, v.qr, v.qm
  from por_cliente v
  join clientes c on c.id = v.cliente_id
  where coalesce(es_mostrador(), false)
    and c.baja is null
    and v.qr + v.qm between 1 and p_max
    and not exists (
      select 1 from membresias f
      where f.cliente_id = c.id and f.inicio > current_date
    )
  order by v.qr + v.qm, c.nombre
$$;

revoke execute on function clientes_pocas_clases(integer) from public, anon;
grant execute on function clientes_pocas_clases(integer) to authenticated;
