-- =============================================================================
-- «Vino sin reservar»: descontar la clase a quien vino sin haber reservado.
--
-- Pedido del usuario (2 dic 2026): a veces la gente va al estudio pero no
-- reservó en la web, y hay que descontarle la clase igual. Se hace desde la
-- clase, al pasar lista: apuntarla y marcarla «Asistió» de una vez.
--
-- ⚠️ El descuento NO se calcula aquí: es una reserva normal, así que la liga a
-- su membresía el trigger `reservas_descuentan_clase` de siempre (la que cubre
-- la fecha de la clase, con saldo en esa modalidad). Sin saldo, no entra. Así
-- el saldo del plan y las estadísticas siguen saliendo de un solo sitio.
--
-- Reglas:
--   · Solo el mostrador (Administración y Recepción).
--   · Solo una clase YA EMPEZADA y no cancelada (antes es una reserva normal).
--   · ⚠️ El AFORO no frena aquí: la persona ya estuvo en la clase. Si 8 de 8
--     reservaron y una no vino, quien ocupó su sitio también se descuenta.
--     La marca `reforme.sin_reserva` solo vive dentro de esta transacción.
--   · En «Actividad» sale como reserva desde el panel con el matiz
--     «Vino sin reservar».
-- =============================================================================

-- El aforo se salta SOLO con la marca de esta función.
create or replace function reserva_con_cupo()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cupos   integer;
  v_ocupado integer;
begin
  select cupos into v_cupos from clases where id = new.clase_id for update;
  if coalesce(current_setting('reforme.sin_reserva', true), '') = 'on' then
    return new;
  end if;
  select count(*) into v_ocupado from reservas where clase_id = new.clase_id;
  if v_ocupado >= v_cupos then
    raise exception 'La clase está llena: no quedan cupos.' using errcode = 'P0001';
  end if;
  return new;
end $$;

create or replace function vino_sin_reservar(p_clase uuid, p_cliente uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clase   clases%rowtype;
  v_reserva uuid;
begin
  -- ⚠️ `coalesce`: `es_mostrador()` devuelve NULL a quien no es del equipo.
  if not coalesce(es_mostrador(), false) then
    raise exception 'Solo recepción y administración descuentan clases.' using errcode = '42501';
  end if;

  select * into v_clase from clases where id = p_clase;
  if not found then
    raise exception 'Esa clase ya no existe.' using errcode = 'P0002';
  end if;
  if v_clase.cancelada then
    raise exception 'La clase se canceló.' using errcode = 'P0001';
  end if;
  if (v_clase.fecha + v_clase.hora_inicio) > localtimestamp then
    raise exception 'La clase todavía no ha empezado: apúntala con una reserva normal.'
      using errcode = 'P0001';
  end if;
  if exists (select 1 from reservas where clase_id = p_clase and cliente_id = p_cliente) then
    raise exception 'Ya estaba en esta clase: márcala «Asistió» en la lista.' using errcode = 'P0001';
  end if;

  perform set_config('reforme.sin_reserva', 'on', true);
  insert into reservas (clase_id, cliente_id) values (p_clase, p_cliente)
    returning id into v_reserva;
  perform set_config('reforme.sin_reserva', '', true);

  -- La lista de espera de una clase empezada ya no sirve, pero por si acaso.
  delete from lista_espera where clase_id = p_clase and cliente_id = p_cliente;

  update actividad_reservas
    set detalle = 'Vino sin reservar'
    where clase_id = p_clase and cliente_id = p_cliente
      and tipo = 'Reservó' and transaccion = txid_current();

  -- Asistió (permisos, fecha, última asistencia): la misma función de siempre.
  perform marcar_asistencia(v_reserva, 'Asistió');

  return v_reserva;
end $$;

revoke execute on function vino_sin_reservar(uuid, uuid) from public, anon;
grant execute on function vino_sin_reservar(uuid, uuid) to authenticated;
