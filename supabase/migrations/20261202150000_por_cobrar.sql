-- =============================================================================
-- Cuentas por cobrar: gente que va a pagar y todavía no ha pagado.
--
-- Pedido del usuario (2 dic 2026): apuntes SUELTOS, sin cliente registrado
-- (decisión suya, frente a volver a fiar planes): «Laura · clase suelta de
-- Reformer · $45.000 · pagará el viernes». No es dinero que haya entrado, así
-- que NO cuenta en ingresos ni en utilidad.
--
-- Al cobrarla, `cobrar_cuenta` la convierte en un ingreso suelto (tabla
-- `ingresos`) en la MISMA transacción y la marca cobrada: así el dinero entra
-- una sola vez y la deuda desaparece de la lista a la vez.
--
-- Solo Administración, como todo Finanzas.
-- =============================================================================

create table por_cobrar (
  id              uuid primary key default gen_random_uuid(),
  nombre          text not null check (length(trim(nombre)) between 2 and 120),
  categoria       categoria_ingreso not null default 'Clase suelta',
  detalle         text check (detalle is null or length(trim(detalle)) between 1 and 200),
  importe         integer not null check (importe > 0),
  anotado         date not null default current_date,
  -- El día en que dijo que pagaría. Opcional: a veces no lo dice.
  pagara_el       date,
  cobrado_en      date,
  ingreso_id      uuid references ingresos (id) on delete restrict,
  registrado_por  uuid references auth.users (id) on delete set null,
  creado_en       timestamptz not null default now(),
  -- Cobrada = tiene su ingreso. Nunca una cosa sin la otra.
  constraint por_cobrar_cobro_completo check ((cobrado_en is null) = (ingreso_id is null))
);

create index por_cobrar_pendientes_idx on por_cobrar (pagara_el) where cobrado_en is null;

alter table por_cobrar enable row level security;

create policy "por_cobrar: Administración lee"
  on por_cobrar for select to authenticated
  using (coalesce(es_admin(), false));

create policy "por_cobrar: Administración anota"
  on por_cobrar for insert to authenticated
  with check (coalesce(es_admin(), false) and cobrado_en is null);

create policy "por_cobrar: Administración edita"
  on por_cobrar for update to authenticated
  using (coalesce(es_admin(), false))
  with check (coalesce(es_admin(), false));

-- Una deuda cobrada ya es historia (tiene su ingreso): no se borra.
create policy "por_cobrar: Administración quita las pendientes"
  on por_cobrar for delete to authenticated
  using (coalesce(es_admin(), false) and cobrado_en is null);

revoke all on por_cobrar from anon;

-- -----------------------------------------------------------------------------
-- Cobrar: crea el ingreso suelto y marca la deuda cobrada, todo o nada.
-- -----------------------------------------------------------------------------
create or replace function cobrar_cuenta(
  p_cuenta uuid,
  p_metodo metodo_pago,
  p_fecha  date
)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_cuenta  por_cobrar%rowtype;
  v_ingreso uuid;
begin
  if not coalesce(es_admin(), false) then
    raise exception 'Solo Administración puede cobrar cuentas.' using errcode = '42501';
  end if;
  if p_metodo is null or p_fecha is null then
    raise exception 'Faltan el método o la fecha.' using errcode = '22023';
  end if;

  -- Bloqueada: dos pulsaciones a la vez no cobran dos veces.
  select * into v_cuenta from por_cobrar where id = p_cuenta for update;
  if not found then
    raise exception 'Esa cuenta no existe.' using errcode = 'P0002';
  end if;
  if v_cuenta.cobrado_en is not null then
    raise exception 'Esa cuenta ya está cobrada.' using errcode = 'P0001';
  end if;

  insert into ingresos (categoria, detalle, importe, fecha, metodo, registrado_por)
  values (
    v_cuenta.categoria,
    left(v_cuenta.nombre || coalesce(' · ' || v_cuenta.detalle, ''), 200),
    v_cuenta.importe,
    p_fecha,
    p_metodo,
    auth.uid()
  )
  returning id into v_ingreso;

  update por_cobrar
    set cobrado_en = p_fecha, ingreso_id = v_ingreso
    where id = p_cuenta;

  return v_ingreso;
end $$;

revoke execute on function cobrar_cuenta(uuid, metodo_pago, date) from public, anon;
grant execute on function cobrar_cuenta(uuid, metodo_pago, date) to authenticated;
