-- =============================================================================
-- Un cobro corregido puede quedar en $0.
--
-- Pedido del usuario (2 dic 2026): a veces el plan se regala (cortesía,
-- canje…) y se registró cobrado. La corrección tiene que poder dejarlo en 0.
--
-- · pagos: 0 SOLO si es una corrección (`corregido_en`). Un cobro nuevo sigue
--   teniendo que ser mayor que 0: registrar un pago de $0 no significa nada.
-- · membresias: 0 se admite (la corrección la mueve con el cobro). Un plan a
--   la venta sigue costando más de 0 (`planes`), así que una venta normal
--   nunca nace en 0.
-- =============================================================================

alter table pagos drop constraint pagos_importe_check;
alter table pagos add constraint pagos_importe_check
  check (importe > 0 or (importe = 0 and corregido_en is not null));

alter table membresias drop constraint membresias_importe_check;
alter table membresias add constraint membresias_importe_check
  check (importe >= 0);

create or replace function corregir_cobro(
  p_pago    uuid,
  p_importe integer,
  p_metodo  metodo_pago,
  p_fecha   date,
  p_motivo  text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pago  pagos%rowtype;
  v_delta integer;
begin
  if not coalesce(es_admin(), false) then
    raise exception 'Solo Administración puede corregir cobros.' using errcode = '42501';
  end if;
  if p_importe is null or p_importe < 0 then
    raise exception 'El importe no puede ser negativo.' using errcode = '22023';
  end if;
  if p_metodo is null or p_fecha is null then
    raise exception 'Faltan el método o la fecha.' using errcode = '22023';
  end if;
  if length(trim(coalesce(p_motivo, ''))) < 3 then
    raise exception 'Escribe el motivo de la corrección.' using errcode = '22023';
  end if;

  select * into v_pago from pagos where id = p_pago for update;
  if not found then
    raise exception 'Ese cobro no existe.' using errcode = 'P0002';
  end if;

  v_delta := p_importe - v_pago.importe;

  if v_pago.membresia_id is not null and v_delta <> 0 then
    update membresias
      set importe = importe + v_delta
      where id = v_pago.membresia_id;
  end if;

  update pagos set
    importe          = p_importe,
    metodo           = p_metodo,
    fecha            = p_fecha,
    importe_original = coalesce(importe_original, v_pago.importe),
    corregido_en     = now(),
    corregido_por    = auth.uid(),
    corregido_motivo = trim(p_motivo)
  where id = p_pago;
end $$;

revoke execute on function corregir_cobro(uuid, integer, metodo_pago, date, text) from public, anon;
grant execute on function corregir_cobro(uuid, integer, metodo_pago, date, text) to authenticated;
