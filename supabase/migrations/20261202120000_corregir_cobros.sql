-- =============================================================================
-- Corregir un cobro desde Finanzas.
--
-- Pedido del usuario (2 dic 2026): a veces un plan se vende POR FUERA de la
-- plataforma con un descuento que la web no tiene (no hay campaña ni descuento
-- puesto en el plan). Recepción lo registra a precio de lista y Finanzas
-- acaba diciendo que entró más dinero del que entró de verdad.
--
-- Hasta aquí un pago no se editaba nunca (RLS sin UPDATE: «es un asiento
-- contable»). Se mantiene esa regla para la API — sigue sin haber política de
-- UPDATE sobre `pagos` — y se abre UNA puerta: `corregir_cobro`, solo para
-- Administración, que deja constancia de qué había, quién lo cambió, cuándo y
-- por qué.
--
-- ⚠️ La membresía se mueve con el pago: `membresias.importe` es «lo que se le
-- cobra» y `membresias_pendientes` resta los pagos de ahí. Si solo bajara el
-- pago, el cliente pasaría a «Debe $X» por el descuento. Se le suma la misma
-- diferencia (importe nuevo − importe viejo del pago), así una membresía que
-- estaba pagada entera sigue pagada entera, y una con deuda vieja conserva la
-- misma deuda.
-- =============================================================================

alter table pagos
  add column importe_original integer,
  add column corregido_en     timestamptz,
  add column corregido_por    uuid references auth.users (id) on delete set null,
  add column corregido_motivo text;

comment on column pagos.importe_original is
  'Lo que se registró la PRIMERA vez, antes de cualquier corrección. NULL = nunca se corrigió.';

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
  -- `coalesce`: es_admin() da NULL a quien no tiene perfil, y `not NULL` no
  -- entra en el if (ver «Asistencia» en docs/CONTEXTO.md).
  if not coalesce(es_admin(), false) then
    raise exception 'Solo Administración puede corregir cobros.' using errcode = '42501';
  end if;
  if p_importe is null or p_importe <= 0 then
    raise exception 'El importe tiene que ser mayor que 0.' using errcode = '22023';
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

  -- Primero la membresía: el trigger `pagos_no_superan_membresia` mira que lo
  -- pagado no pase de su importe, y con el importe viejo un cobro que SUBE
  -- no cabría. Si baja hasta 0 o menos, el `check (importe > 0)` lo frena.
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

-- Supabase concede EXECUTE a anon y authenticated por nombre: revocar a
-- PUBLIC no basta.
revoke execute on function corregir_cobro(uuid, integer, metodo_pago, date, text) from public, anon;
grant execute on function corregir_cobro(uuid, integer, metodo_pago, date, text) to authenticated;
