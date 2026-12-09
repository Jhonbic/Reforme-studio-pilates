-- =============================================================================
-- Planes en la portada (dic 2026)
--
-- La portada enseña los planes a la venta a cualquiera, sin sesión. La tabla
-- `planes` sigue cerrada a `anon` (RLS: personal y clientes): el público solo
-- los ve a través de esta función, con las columnas que pinta la tarjeta y
-- solo los que se venden. Mismo patrón que `estado_campana()`.
-- =============================================================================

create or replace function planes_publicos()
returns table (
  id               uuid,
  nombre           text,
  precio           integer,
  vigencia_dias    integer,
  modalidad        modalidad_plan,
  clases_reformer  integer,
  clases_mat       integer,
  descuento_pct    integer,
  descuento_hasta  date,
  destacado        boolean,
  caracteristicas  text[]
)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.nombre, p.precio, p.vigencia_dias, p.modalidad,
         p.clases_reformer, p.clases_mat, p.descuento_pct, p.descuento_hasta,
         p.destacado, p.caracteristicas
  from planes p
  where p.se_vende
  order by p.precio, p.nombre
$$;

comment on function planes_publicos() is
  'Catálogo a la venta para la web pública (también sin sesión). Solo lo que enseña la tarjeta.';

-- Supabase concede EXECUTE a `anon` y `authenticated` por nombre en cada
-- función nueva: se revoca todo y se concede a propósito.
revoke execute on function planes_publicos() from public, anon, authenticated;
grant execute on function planes_publicos() to anon, authenticated;
