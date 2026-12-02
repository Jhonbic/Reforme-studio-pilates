-- =============================================================================
-- Ingresos sueltos: dinero que entra sin cliente registrado.
--
-- Pedido del usuario (2 dic 2026): a veces alguien llega solo por una clase y
-- no tiene sentido darlo de alta (ficha, plan, membresía) para cobrarle. Se
-- anota directamente en Finanzas, como un gasto pero al revés.
--
-- Va en su propia tabla y NO en `pagos`: un pago es siempre de un cliente
-- (`cliente_id not null`) y casi siempre de una membresía, y de él cuelgan la
-- deuda, la campaña y las estadísticas por cliente. Un ingreso suelto no tiene
-- nada de eso.
--
-- Solo Administración (como `gastos`): Finanzas es suya.
-- =============================================================================

create type categoria_ingreso as enum ('Clase suelta', 'Otro');

create table ingresos (
  id              uuid primary key default gen_random_uuid(),
  categoria       categoria_ingreso not null,
  -- Opcional: quién vino, qué se vendió… La categoría ya dice lo esencial.
  detalle         text check (detalle is null or length(trim(detalle)) between 1 and 200),
  importe         integer not null check (importe > 0),
  fecha           date not null,
  metodo          metodo_pago not null,
  registrado_por  uuid references auth.users (id) on delete set null,
  creado_en       timestamptz not null default now()
);

create index ingresos_fecha_idx on ingresos (fecha desc);

-- Un ingreso ya ocurrió: misma regla que pagos y gastos.
create trigger ingresos_no_futuros
  before insert or update on ingresos
  for each row execute function pago_no_futuro();

alter table ingresos enable row level security;

create policy "ingresos: solo Administración"
  on ingresos for all
  to authenticated
  using (coalesce(es_admin(), false))
  with check (coalesce(es_admin(), false));

revoke all on ingresos from anon;
