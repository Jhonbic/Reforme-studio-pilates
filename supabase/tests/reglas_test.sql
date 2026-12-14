-- =============================================================================
-- Reglas de la base: lo que protege los datos aunque alguien se salte la app.
--
-- Ejecutar con:  npx supabase test db      (local, con `supabase start`)
-- Lo ejecuta también la CI en cada push (.github/workflows/ci.yml).
--
-- Todo va en UNA transacción que se deshace al final: los datos de prueba no
-- quedan en la base. Las fechas son de 2031 para no chocar con la semilla.
-- Para hacerse pasar por alguien se cambia de rol y se fija el `sub` del JWT,
-- que es lo que lee `auth.uid()`.
-- =============================================================================

begin;
create extension if not exists pgtap with schema extensions;
select plan(236);

-- Fixtures -------------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'admin-test@reforme.local'),
  ('00000000-0000-0000-0000-0000000000c1', 'cliente-con-plan@reforme.local'),
  ('00000000-0000-0000-0000-0000000000c2', 'cliente-sin-plan@reforme.local'),
  ('00000000-0000-0000-0000-0000000000f1', 'cuenta-sin-nada@reforme.local'),
  ('00000000-0000-0000-0000-0000000000a2', 'instructora-test@reforme.local'),
  ('00000000-0000-0000-0000-0000000000a3', 'otra-instructora@reforme.local');

insert into perfiles (id, nombre, rol)
  values ('00000000-0000-0000-0000-0000000000a1', 'Admin test', 'Administración');

insert into perfiles (id, nombre, rol) values
  ('00000000-0000-0000-0000-0000000000a2', 'Instructora test', 'Instructora'),
  ('00000000-0000-0000-0000-0000000000a3', 'Otra instructora', 'Instructora');

insert into equipo (id, nombre, correo, rol, cuenta_id) values
  ('00000000-0000-0000-0000-0000000000e1', 'Instructora test', 'instructora-test@reforme.local', 'Instructora',
   '00000000-0000-0000-0000-0000000000a2'),
  ('00000000-0000-0000-0000-0000000000e2', 'Otra instructora', 'otra-instructora@reforme.local', 'Instructora',
   '00000000-0000-0000-0000-0000000000a3');

-- Con cuenta web, así que con la ficha completa (`clientes_web_con_ficha_completa`).
insert into clientes (id, nombre, identificacion, cuenta_id, acepta_terminos,
                      correo, telefono, fecha_nacimiento, direccion, emergencia_nombre, emergencia_telefono) values
  ('00000000-0000-0000-0000-0000000000d1', 'Cliente con plan', 'TEST001', '00000000-0000-0000-0000-0000000000c1', true,
   'cliente-con-plan@reforme.local', '3000000001', '1990-01-01', 'Calle de prueba 1', 'Contacto Prueba', '3000000101'),
  ('00000000-0000-0000-0000-0000000000d2', 'Cliente sin plan', 'TEST002', '00000000-0000-0000-0000-0000000000c2', true,
   'cliente-sin-plan@reforme.local', '3000000002', '1990-01-01', 'Calle de prueba 2', 'Contacto Prueba', '3000000102');

-- Plan propio: el test no depende de la semilla (en la CI la base está vacía).
-- Fusión con 1 de Reformer y 2 de Mat: pocas, para poder agotarlas.
insert into planes (id, nombre, precio, vigencia_dias, modalidad, clases_reformer, clases_mat)
  values ('00000000-0000-0000-0000-0000000000b1', 'Plan de test', 100000, 365, 'Fusión', 1, 2);
-- Sin decir las clases: el trigger las copia del plan.
insert into membresias (cliente_id, plan_id, inicio, vencimiento, importe)
  values ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000b1',
          '2031-01-01', '2031-12-31', 100000);

-- En local la base trae la agenda de ejemplo: las clases de hoy y mañana se
-- anulan (dentro de esta transacción) para que la clase de prueba «dentro de
-- una hora» no choque por sala con una de la semilla. En la CI no hay nada.
update clases set cancelada = true where fecha between current_date and current_date + 1;

-- Igual con una campaña de descuento que haya en local: cambiaría lo que cobra
-- `registrar_membresia` en los tests de descuentos. Se quita dentro de esta
-- transacción (las membresías se desligan antes: la clave es `restrict`).
update membresias set campana_id = null, campana_pct = null where campana_id is not null;
delete from campanas;

-- Agenda: instructoras ------------------------------------------------------------
-- ⚠️ Desde nov 2026 una instructora SÍ puede tener dos clases a la vez
-- (Reformer y Mat, cada una en su sala), y una clase puede llevar dos.
select lives_ok(
  $$insert into clases (id, tipo, fecha, hora_inicio, duracion_min, instructora_id, cupos)
    values ('00000000-0000-0000-0000-00000000aa01', 'Reformer', '2031-03-03', '07:00', 50,
            '00000000-0000-0000-0000-0000000000e1', 1)$$,
  'se programa una clase');

select lives_ok(
  $$insert into clases (tipo, fecha, hora_inicio, duracion_min, instructora_id, cupos)
    values ('Reformer', '2031-03-03', '07:50', 50, '00000000-0000-0000-0000-0000000000e1', 8)$$,
  'encadenar 07:00–07:50 y 07:50–08:40 NO es solaparse');

select lives_ok(
  $$insert into clases (tipo, fecha, hora_inicio, duracion_min, instructora_id, cupos)
    values ('Mat', '2031-03-03', '07:00', 50, '00000000-0000-0000-0000-0000000000e1', 8)$$,
  'la misma instructora da Reformer y Mat a la misma hora: ya no hay bloqueo de instructora');

select lives_ok(
  $$insert into clases (tipo, fecha, hora_inicio, duracion_min, instructora_id, cupos, cancelada)
    values ('Mat', '2031-03-03', '07:30', 30, '00000000-0000-0000-0000-0000000000e1', 8, true)$$,
  'una clase cancelada deja libre su hueco');

select lives_ok(
  $$insert into clases (tipo, fecha, hora_inicio, duracion_min, instructora_id, instructora2_id, cupos)
    values ('Reformer', '2031-03-03', '09:00', 50,
            '00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000e2', 8)$$,
  'una clase puede llevar dos instructoras');

select throws_ok(
  $$insert into clases (tipo, fecha, hora_inicio, duracion_min, instructora_id, instructora2_id, cupos)
    values ('Mat', '2031-03-03', '09:00', 50,
            '00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000e1', 8)$$,
  '23514', null,
  'la segunda instructora tiene que ser otra persona');

-- Salas: una de Reformer y una de Mat, 8 personas cada una --------------------
select throws_ok(
  $$insert into clases (tipo, fecha, hora_inicio, duracion_min, instructora_id, cupos)
    values ('Reformer', '2031-03-03', '07:20', 50, '00000000-0000-0000-0000-0000000000e2', 8)$$,
  '23P01', null,
  'dos clases no pueden ocupar la misma sala a la vez, aunque sean de instructoras distintas');

select throws_ok(
  $$insert into clases (tipo, fecha, hora_inicio, duracion_min, instructora_id, cupos)
    values ('Mat', '2031-03-10', '07:00', 50, '00000000-0000-0000-0000-0000000000e2', 9)$$,
  'P0001', 'En la sala de Mat caben 8 personas: no se pueden abrir 9 cupos.',
  'los cupos no pasan del aforo de la sala');

insert into clases (id, tipo, fecha, hora_inicio, duracion_min, instructora_id, cupos, sala)
  values ('00000000-0000-0000-0000-00000000aa10', 'Mat', '2031-03-11', '07:00', 50,
          '00000000-0000-0000-0000-0000000000e2', 8, 'Reformer');
select is(
  (select sala from clases where id = '00000000-0000-0000-0000-00000000aa10'),
  'Mat',
  'una clase de Mat va siempre en la sala de Mat, se diga lo que se diga');

select throws_ok(
  $$insert into clases (tipo, fecha, hora_inicio, duracion_min, instructora_id, cupos, sala)
    values ('Privada', '2031-03-03', '07:10', 30, '00000000-0000-0000-0000-0000000000e1', 1, 'Mat')$$,
  '23P01', null,
  'una privada ocupa la sala que se elija: en la de Mat choca con la clase de Mat');

-- Agenda: aforo ------------------------------------------------------------------
select lives_ok(
  $$insert into reservas (clase_id, cliente_id)
    values ('00000000-0000-0000-0000-00000000aa01', '00000000-0000-0000-0000-0000000000d2')$$,
  'se reserva el único cupo');

select throws_ok(
  $$insert into reservas (clase_id, cliente_id)
    values ('00000000-0000-0000-0000-00000000aa01', '00000000-0000-0000-0000-0000000000d1')$$,
  'P0001', 'La clase está llena: no quedan cupos.',
  'nunca más reservas que cupos');

select throws_ok(
  $$delete from clases where id = '00000000-0000-0000-0000-00000000aa01'$$,
  '23503', null,
  'una clase con reservas no se borra: se cancela');

select lives_ok(
  $$update clases set cupos = 2 where id = '00000000-0000-0000-0000-00000000aa01'$$,
  'subir el aforo se puede');
-- Con 1 reserva hecha, bajar a 0 lo frena el trigger antes que el CHECK.
select throws_ok(
  $$update clases set cupos = 0 where id = '00000000-0000-0000-0000-00000000aa01'$$,
  'P0001', 'Ya hay 1 reservas: el aforo no puede bajar de ahí.',
  'el aforo no baja por debajo de las reservas ya hechas');

-- Una clase futura con cupo, y otra que empieza dentro de una hora.
insert into clases (id, tipo, fecha, hora_inicio, duracion_min, instructora_id, cupos) values
  ('00000000-0000-0000-0000-00000000aa02', 'Mat', '2031-03-04', '09:00', 55, '00000000-0000-0000-0000-0000000000e1', 8),
  ('00000000-0000-0000-0000-00000000aa03', 'Mat',
   (localtimestamp + interval '1 hour')::date,
   (localtimestamp + interval '1 hour')::time, 30, '00000000-0000-0000-0000-0000000000e1', 8);
insert into reservas (clase_id, cliente_id)
  values ('00000000-0000-0000-0000-00000000aa03', '00000000-0000-0000-0000-0000000000d1');
-- Para agotar el saldo: más Mat, dos Reformer y una Privada, en días distintos.
insert into clases (id, tipo, fecha, hora_inicio, duracion_min, instructora_id, cupos) values
  ('00000000-0000-0000-0000-00000000aa04', 'Mat',      '2031-03-05', '09:00', 55, '00000000-0000-0000-0000-0000000000e1', 8),
  ('00000000-0000-0000-0000-00000000aa05', 'Mat',      '2031-03-06', '09:00', 55, '00000000-0000-0000-0000-0000000000e1', 8),
  ('00000000-0000-0000-0000-00000000aa06', 'Reformer', '2031-03-07', '09:00', 50, '00000000-0000-0000-0000-0000000000e1', 8),
  ('00000000-0000-0000-0000-00000000aa07', 'Reformer', '2031-03-08', '09:00', 50, '00000000-0000-0000-0000-0000000000e1', 8),
  ('00000000-0000-0000-0000-00000000aa08', 'Privada',  '2031-03-09', '09:00', 50, '00000000-0000-0000-0000-0000000000e1', 1);

select is(
  (select clases_mat from membresias where cliente_id = '00000000-0000-0000-0000-0000000000d1'),
  2, 'una membresía insertada sin clases copia las del plan');

-- Permisos: sin sesión ------------------------------------------------------------
set local role anon;
select throws_ok(
  $$select count(*) from clientes$$,
  '42501', null,
  'sin sesión (clave pública) no se leen clientes');
select throws_ok(
  $$select * from agenda_cliente('2031-01-01', '2031-12-31')$$,
  '42501', null,
  'sin sesión no se llama a la agenda de cliente');
reset role;

-- Permisos: una cuenta sin perfil ni ficha (alguien que se registró por la API) --
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000f1","role":"authenticated"}';
select is((select count(*)::int from clientes), 0,
  'registrarse por la API no da acceso a ningún cliente');
select throws_ok(
  $$select * from saldo_clases('00000000-0000-0000-0000-0000000000d1')$$,
  '42501', null,
  'una cuenta sin perfil ni ficha no ve el saldo de nadie');
reset role;

-- Permisos: Administración ---------------------------------------------------------
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select ok((select count(*) from clientes) >= 2, 'Administración ve a los clientes');
select throws_ok(
  $$select reservar_mi_clase('00000000-0000-0000-0000-00000000aa02')$$,
  'P0001', 'Esta cuenta no es de un cliente.',
  'una cuenta del equipo no reserva como cliente');
reset role;

-- Permisos: un cliente ---------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}';
select is((select count(*)::int from clientes), 1, 'un cliente solo ve SU ficha');
select is((select count(*)::int from equipo), 0, 'un cliente no ve el equipo (correos, teléfonos)');
select throws_ok(
  $$insert into reservas (clase_id, cliente_id)
    values ('00000000-0000-0000-0000-00000000aa02', '00000000-0000-0000-0000-0000000000d1')$$,
  '42501', null,
  'un cliente no escribe en reservas directamente');
select lives_ok(
  $$select reservar_mi_clase('00000000-0000-0000-0000-00000000aa02')$$,
  'con plan vigente ese día, reserva');
select throws_ok(
  $$select cancelar_mi_reserva('00000000-0000-0000-0000-00000000aa03')$$,
  'P0001', null,
  'no se cancela a menos de 2 horas');

-- Clases por plan: reservar descuenta, sin saldo no se reserva.
select is(
  (select usadas_mat from saldo_clases('00000000-0000-0000-0000-0000000000d1')),
  1, 'reservar descuenta una clase de su modalidad');
select lives_ok(
  $$select reservar_mi_clase('00000000-0000-0000-0000-00000000aa04')$$,
  'segunda clase de Mat: quedaba una');
select throws_ok(
  $$select reservar_mi_clase('00000000-0000-0000-0000-00000000aa05')$$,
  'P0001', 'No quedan clases de Mat en el plan para ese día.',
  'sin saldo de esa modalidad no se reserva');
select lives_ok(
  $$select cancelar_mi_reserva('00000000-0000-0000-0000-00000000aa04')$$,
  'cancelar con tiempo se puede');
select lives_ok(
  $$select reservar_mi_clase('00000000-0000-0000-0000-00000000aa05')$$,
  'la clase cancelada a tiempo vuelve al saldo');
select lives_ok(
  $$select reservar_mi_clase('00000000-0000-0000-0000-00000000aa06')$$,
  'un plan Fusión también reserva Reformer, de su otra bolsa');
select throws_ok(
  $$select reservar_mi_clase('00000000-0000-0000-0000-00000000aa08')$$,
  'P0001', 'Las clases privadas se reservan en recepción.',
  'las privadas no se reservan desde la web');
select throws_ok(
  $$select * from saldo_clases('00000000-0000-0000-0000-0000000000d2')$$,
  '42501', null,
  'un cliente no ve el saldo de otro');
reset role;

-- Si el ESTUDIO cancela la clase, la clase vuelve al saldo.
update clases set cancelada = true where id = '00000000-0000-0000-0000-00000000aa06';
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}';
select lives_ok(
  $$select reservar_mi_clase('00000000-0000-0000-0000-00000000aa07')$$,
  'una clase cancelada por el estudio no gasta la clase');
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}';
select throws_ok(
  $$select reservar_mi_clase('00000000-0000-0000-0000-00000000aa02')$$,
  'P0001', null,
  'sin plan que cubra el día de la clase, no reserva');
reset role;

-- Recepción tampoco reserva sin saldo; la venta copia las clases del plan.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select throws_ok(
  $$insert into reservas (clase_id, cliente_id)
    values ('00000000-0000-0000-0000-00000000aa02', '00000000-0000-0000-0000-0000000000d2')$$,
  'P0001', null,
  'recepción tampoco reserva a quien no tiene plan');
select lives_ok(
  $$select registrar_membresia('00000000-0000-0000-0000-0000000000d2',
                               '00000000-0000-0000-0000-0000000000b1', 'Efectivo')$$,
  'se vende un plan');
select is(
  (select clases_reformer || '+' || clases_mat from membresias
   where cliente_id = '00000000-0000-0000-0000-0000000000d2'),
  '1+2', 'la venta copia las clases del plan a la membresía');
reset role;

-- Asistencia -----------------------------------------------------------------------
-- Una clase YA PASADA de la instructora test, con una reserva de «Cliente con plan».
-- Sin sesión simulada (carga del sistema): si no, la regla de saldo la frenaría.
set local request.jwt.claims to '{}';
insert into clases (id, tipo, fecha, hora_inicio, duracion_min, instructora_id, cupos) values
  ('00000000-0000-0000-0000-00000000aa09', 'Mat', '2020-01-06', '09:00', 55, '00000000-0000-0000-0000-0000000000e1', 8);
insert into reservas (id, clase_id, cliente_id) values
  ('00000000-0000-0000-0000-0000000000ab', '00000000-0000-0000-0000-00000000aa09', '00000000-0000-0000-0000-0000000000d1');

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}';
select throws_ok(
  $$select marcar_asistencia('00000000-0000-0000-0000-0000000000ab', 'Asistió')$$,
  '42501', null, 'un cliente no marca su propia asistencia');
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}';
select throws_ok(
  $$select marcar_asistencia('00000000-0000-0000-0000-0000000000ab', 'Asistió')$$,
  '42501', null, 'otra instructora no marca una clase que no es suya');
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}';
select lives_ok(
  $$select marcar_asistencia('00000000-0000-0000-0000-0000000000ab', 'Asistió')$$,
  'la instructora de la clase marca la asistencia');
reset role;

-- La SEGUNDA instructora de una clase también pasa lista (nov 2026).
set local request.jwt.claims to '{}';
insert into clases (id, tipo, fecha, hora_inicio, duracion_min, instructora_id, instructora2_id, cupos) values
  -- En 2019: el historial de 2020 que se comprueba más abajo espera una sola clase.
  ('00000000-0000-0000-0000-00000000aa0b', 'Reformer', '2019-12-10', '09:00', 50,
   '00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000e2', 8);
insert into reservas (id, clase_id, cliente_id) values
  ('00000000-0000-0000-0000-0000000000ac', '00000000-0000-0000-0000-00000000aa0b', '00000000-0000-0000-0000-0000000000d1');
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}';
select lives_ok(
  $$select marcar_asistencia('00000000-0000-0000-0000-0000000000ac', 'Asistió')$$,
  'la segunda instructora de la clase también marca la asistencia');
reset role;

select ok(
  (select ultima_asistencia >= '2020-01-06' from clientes where id = '00000000-0000-0000-0000-0000000000d1'),
  '«Asistió» actualiza la última asistencia del cliente');

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select throws_ok(
  $$select marcar_asistencia(
      (select id from reservas where clase_id = '00000000-0000-0000-0000-00000000aa02'
                                 and cliente_id = '00000000-0000-0000-0000-0000000000d1'),
      'Asistió')$$,
  'P0001', 'La clase todavía no ha empezado.',
  'no se marca la asistencia de una clase que no ha empezado');
select lives_ok(
  $$select marcar_asistencia('00000000-0000-0000-0000-0000000000ab', 'No vino')$$,
  'recepción o administración corrigen una marca');
select throws_ok(
  $$select * from mi_historial('2020-01-01', '2020-12-31')$$,
  'P0001', 'Esta cuenta no es de un cliente.',
  'una cuenta del equipo no tiene historial de cliente');
reset role;

-- Historial del cliente (calendario del Inicio de /mi-cuenta) -----------------
-- Sigue con la clase pasada de 2020, marcada «No vino» justo arriba.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}';
select is(
  (select asistencia::text from mi_historial('2020-01-01', '2020-12-31')),
  'No vino',
  'el cliente ve sus clases pasadas con su asistencia');
select is(
  (select count(*)::int from mi_historial('2031-01-01', '2031-12-31')),
  0,
  'el historial no trae clases que no han empezado (esas van por la agenda)');
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}';
select is(
  (select count(*)::int from mi_historial('2020-01-01', '2020-12-31')),
  0,
  'un cliente no ve el historial de otro');
reset role;

set local role anon;
select throws_ok(
  $$select * from mi_historial('2020-01-01', '2020-12-31')$$,
  '42501', null,
  'sin sesión no se pide el historial');
select throws_ok(
  $$select actualizar_mis_datos('3001112233', 'Calle 1 # 2-3', null, 'Ana Pérez', '3009998877')$$,
  '42501', null,
  'sin sesión no se cambian datos de nadie');
reset role;

-- Mi perfil: el cliente corrige sus datos de CONTACTO, y solo los suyos -------
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}';
select lives_ok(
  $$select actualizar_mis_datos('3001112233', '  Calle nueva # 2-3 ', 'Sura', 'Ana Pérez', '3009998877')$$,
  'el cliente corrige su teléfono, dirección, EPS y emergencia');
select throws_ok(
  $$select actualizar_mis_datos('12345', 'Calle nueva # 2-3', null, 'Ana Pérez', '3009998877')$$,
  'P0001', 'Un móvil colombiano son 10 dígitos y empieza por 3.',
  'un teléfono que no es un móvil colombiano no se guarda');
reset role;
select is(
  (select telefono || '|' || direccion || '|' || eps from clientes where id = '00000000-0000-0000-0000-0000000000d1'),
  '3001112233|Calle nueva # 2-3|Sura',
  'se guardó en SU ficha, con la dirección sin espacios de sobra');
select is(
  (select nombre from clientes where id = '00000000-0000-0000-0000-0000000000d1'),
  'Cliente con plan',
  'el nombre no se puede tocar desde aquí');

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select throws_ok(
  $$select actualizar_mis_datos('3001112233', 'Calle 1 # 2-3', null, 'Ana Pérez', '3009998877')$$,
  'P0001', 'Esta cuenta no es de un cliente.',
  'una cuenta del equipo no tiene «mis datos» de cliente');
reset role;

-- Agenda automática: el horario manda ------------------------------------------
-- Se despeja lo de hoy en adelante (en local la semilla tiene agenda) y la
-- agenda se fija hasta dentro de 13 días. La franja de prueba: mañana, 07:00,
-- sala de Reformer → dentro de la ventana caen mañana y dentro de 8 días.
set local request.jwt.claims to '{}';
update horario_semanal set activa = false, instructora_id = null;
-- ⚠️ La franja se crea si falta: el horario del estudio no tiene 07:00 el
-- sábado ni nada el domingo, y el test fallaba los viernes y los sábados.
insert into horario_semanal (dia, hora_inicio, sala)
  values (extract(isodow from current_date + 1), '07:00', 'Reformer')
  on conflict do nothing;
delete from reservas where clase_id in (select id from clases where fecha >= current_date);
delete from clases where fecha >= current_date;
-- Las clases PASADAS de otras series (en local quedan de pruebas a mano) no
-- deben contar en los recuentos de «clases con franja» de este bloque.
update clases set franja_id = null where franja_id is not null;
update ajustes set agenda_generada_hasta = current_date + 13;

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
update horario_semanal set activa = true, instructora_id = '00000000-0000-0000-0000-0000000000e1'
  where dia = extract(isodow from current_date + 1) and hora_inicio = '07:00' and sala = 'Reformer';
select is(
  (select count(*)::int from clases c join horario_semanal h on h.id = c.franja_id
    where h.dia = extract(isodow from current_date + 1) and h.hora_inicio = '07:00' and h.sala = 'Reformer'),
  2, 'encender una franja crea sus clases hasta donde llega la agenda');

update horario_semanal set instructora_id = '00000000-0000-0000-0000-0000000000e2'
  where dia = extract(isodow from current_date + 1) and hora_inicio = '07:00' and sala = 'Reformer';
select is(
  (select count(*)::int from clases where franja_id is not null and instructora_id = '00000000-0000-0000-0000-0000000000e2'),
  2, 'cambiar la instructora de la franja la cambia en sus próximas clases');
reset role;

-- Alguien reserva la de mañana; luego se apaga la franja.
set local request.jwt.claims to '{}';
insert into reservas (clase_id, cliente_id)
  select id, '00000000-0000-0000-0000-0000000000d2' from clases
  where franja_id is not null and fecha = current_date + 1;

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
update horario_semanal set activa = false
  where dia = extract(isodow from current_date + 1) and hora_inicio = '07:00' and sala = 'Reformer';
select results_eq(
  $$select fecha from clases where franja_id is not null$$,
  $$values (current_date + 1)$$,
  'apagar la franja borra las clases que nadie reservó y deja la reservada');

update horario_semanal set activa = true
  where dia = extract(isodow from current_date + 1) and hora_inicio = '07:00' and sala = 'Reformer';
select is(
  (select count(*)::int from clases where franja_id is not null), 2,
  'volver a encenderla no duplica la que se quedó');

delete from clases where franja_id is not null and fecha = current_date + 8;
select extender_agenda();
-- Rellenar solo añade lo NUEVO (de 14 días en adelante): lo ya generado no se
-- toca, y por eso la del día 8, borrada a mano, no vuelve.
select is(
  (select count(*)::int from clases where franja_id is not null and fecha <= current_date + 13), 1,
  'una clase borrada a mano no vuelve al rellenar la agenda');
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}';
select throws_ok(
  $$select extender_agenda()$$,
  '42501', null,
  'un cliente no rellena la agenda');
reset role;

-- Configuración ------------------------------------------------------------
-- Sigue con la franja de mañana a las 07:00 (Reformer) del bloque anterior:
-- hay clase mañana (reservada), y en los días 15 y 22.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
insert into dias_cerrados (fecha, motivo) values (current_date + 15, 'Festivo de prueba');
select is(
  (select count(*)::int from clases where franja_id is not null and fecha = current_date + 15), 0,
  'cerrar un día quita sus clases que nadie reservó');
insert into dias_cerrados (fecha, motivo) values (current_date + 1, 'Cerrado de prueba');
select is(
  (select count(*)::int from clases where franja_id is not null and fecha = current_date + 1), 1,
  'cerrar un día deja las clases que ya tenían reservas');
delete from dias_cerrados where fecha = current_date + 15;
select is(
  (select count(*)::int from clases where franja_id is not null and fecha = current_date + 15), 1,
  'abrir otra vez el día devuelve la clase del horario');
update salas set capacidad = 6 where id = 'Reformer';
select is(
  (select cupos from clases where franja_id is not null and fecha = current_date + 22), 6,
  'bajar el aforo de la sala lo baja en sus próximas clases');
update ajustes set horas_para_cancelar = 0;
reset role;

-- Clases semanales desde la agenda (con fecha de fin) -------------------------
-- La serie de prueba: sala de Mat a las 10:00, el mismo día de la semana que
-- el día 2, pero EMPEZANDO la semana siguiente (día 9) y hasta el día 23 →
-- días 9, 16 y 23.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select is(
  (select (crear_clase_semanal(current_date + 9, '10:00', 'Mat', 50,
                               '00000000-0000-0000-0000-0000000000e1', 5, current_date + 23) ->> 'creadas')::int),
  3, 'crear una clase semanal crea TODAS sus clases hasta la fecha de fin');
select is(
  (select count(*)::int from clases where sala = 'Mat' and hora_inicio = '10:00' and fecha = current_date + 2),
  0, 'la serie empieza el día elegido: la semana anterior no tiene clase');
select is(
  (select count(*)::int from clases c join horario_semanal h on h.id = c.franja_id
    where h.sala = 'Mat' and h.hora_inicio = '10:00' and c.cupos = 5),
  3, 'las clases de la serie llevan sus cupos');
select throws_ok(
  $$select crear_clase_semanal(current_date + 9, '10:00', 'Mat', 50,
                               '00000000-0000-0000-0000-0000000000e2', 8, current_date + 30)$$,
  'P0001', 'Ya hay una clase semanal ese día a esa hora en esa sala.',
  'no se crea dos veces la misma clase semanal');

-- El primer día choca: no se crea nada.
insert into clases (tipo, fecha, hora_inicio, duracion_min, instructora_id, cupos)
  values ('Reformer', current_date + 3, '11:00', 50, '00000000-0000-0000-0000-0000000000e2', 6);
select throws_ok(
  $$select crear_clase_semanal(current_date + 3, '11:00', 'Reformer', 50,
                               '00000000-0000-0000-0000-0000000000e1', 6, current_date + 30)$$,
  'P0001', 'Ese día la sala ya está ocupada a esa hora.',
  'si el primer día está ocupado, la clase semanal no se crea');
select ok(
  not exists (select 1 from horario_semanal
              where dia = extract(isodow from current_date + 3) and hora_inicio = '11:00'
                and sala = 'Reformer' and activa),
  '…y no queda ninguna serie a medias');

-- Una serie con dos instructoras se las pasa a todas sus clases (nov 2026).
select crear_clase_semanal(current_date + 5, '13:00', 'Reformer', 50,
                           '00000000-0000-0000-0000-0000000000e1', 6, current_date + 12,
                           '00000000-0000-0000-0000-0000000000e2');
select is(
  (select count(*)::int from clases c join horario_semanal h on h.id = c.franja_id
    where h.sala = 'Reformer' and h.hora_inicio = '13:00'
      and c.instructora_id = '00000000-0000-0000-0000-0000000000e1'
      and c.instructora2_id = '00000000-0000-0000-0000-0000000000e2'),
  2, 'las clases de una serie con dos instructoras llevan a las dos');
reset role;

-- Se quita a mano la del día 16 y se rellena la agenda desde atrás: una
-- serie con fin no se toca (sus clases ya se crearon al programarla).
set local request.jwt.claims to '{}';
delete from clases c using horario_semanal h
  where h.id = c.franja_id and h.sala = 'Mat' and h.hora_inicio = '10:00' and c.fecha = current_date + 16;
update ajustes set agenda_generada_hasta = current_date + 13 where id;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select extender_agenda();
select is(
  (select count(*)::int from clases c join horario_semanal h on h.id = c.franja_id
    where h.sala = 'Mat' and h.hora_inicio = '10:00'),
  2, 'el relleno de cada noche no toca una serie con fin: lo quitado a mano no vuelve');

-- Alargar hasta el día 37: salen el 30 y el 37 (no el 16, que estaba dentro).
select is(
  (select r ->> 'cambiadas' || '/' || (r ->> 'creadas') from (
     select editar_clase_semanal(
       (select id from horario_semanal where sala = 'Mat' and hora_inicio = '10:00' and activa),
       '00000000-0000-0000-0000-0000000000e2', 55, 4, current_date + 37) r) x),
  '2/2', 'alargar la serie cambia las que hay y crea solo las de después del fin anterior');
select results_eq(
  $$select c.fecha - current_date from clases c join horario_semanal h on h.id = c.franja_id
    where h.sala = 'Mat' and h.hora_inicio = '10:00' and c.instructora_id = '00000000-0000-0000-0000-0000000000e2'
      and c.duracion_min = 55 and c.cupos = 4 order by c.fecha$$,
  $$values (9), (23), (30), (37)$$,
  'las clases nuevas salen ya con los datos nuevos');
reset role;

-- Alguien reserva la del día 30; se acorta la serie al día 23.
set local request.jwt.claims to '{}';
insert into reservas (clase_id, cliente_id)
  select c.id, '00000000-0000-0000-0000-0000000000d2' from clases c
  join horario_semanal h on h.id = c.franja_id
  where h.sala = 'Mat' and h.hora_inicio = '10:00' and c.fecha in (current_date + 23, current_date + 30);
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select is(
  (select r ->> 'quitadas' || '/' || (r ->> 'canceladas') from (
     select editar_clase_semanal(
       (select id from horario_semanal where sala = 'Mat' and hora_inicio = '10:00' and activa),
       '00000000-0000-0000-0000-0000000000e2', 55, 4, current_date + 23) r) x),
  '1/1', 'acortar la serie borra las que sobran y cancela las que tienen reservas');

select is(
  quitar_clase_semanal((select id from horario_semanal where sala = 'Mat' and hora_inicio = '10:00' and activa)),
  '{"borradas": 1, "canceladas": 1}'::jsonb,
  'quitar una clase semanal borra las vacías y cancela la que tiene reservas');
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}';
select throws_ok(
  $$select crear_clase_semanal(current_date + 9, '12:00', 'Mat', 50,
                               '00000000-0000-0000-0000-0000000000e1', 8, current_date + 30)$$,
  '42501', null,
  'un cliente no crea clases semanales');
reset role;

-- Una clase que empieza dentro de 30 min, con la cliente apuntada (el bloque
-- de agenda borró las de hoy en adelante).
set local request.jwt.claims to '{}';
insert into clases (id, tipo, fecha, hora_inicio, duracion_min, instructora_id, cupos) values
  ('00000000-0000-0000-0000-00000000aa11', 'Mat',
   (localtimestamp + interval '30 minutes')::date,
   (localtimestamp + interval '30 minutes')::time, 30, '00000000-0000-0000-0000-0000000000e2', 8);
insert into reservas (clase_id, cliente_id)
  values ('00000000-0000-0000-0000-00000000aa11', '00000000-0000-0000-0000-0000000000d1');

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}';
select lives_ok(
  $$select cancelar_mi_reserva('00000000-0000-0000-0000-00000000aa11')$$,
  'con el plazo de cancelación en 0 horas se cancela hasta que empiece');
reset role;

-- Lista de espera y reprogramar ---------------------------------------------
-- Dos clientes más: d3 con un plan de Mat de sobra y d4 sin plan. Clases de
-- Mat en mayo de 2031: X (1 cupo, ocupado por d1), Z (1 cupo, ocupado) y W
-- (8 cupos).
set local request.jwt.claims to '{}';
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000c3', 'cliente-espera@reforme.local'),
  ('00000000-0000-0000-0000-0000000000c4', 'cliente-sin-plan-espera@reforme.local');
insert into clientes (id, nombre, identificacion, cuenta_id, acepta_terminos,
                      correo, telefono, fecha_nacimiento, direccion, emergencia_nombre, emergencia_telefono) values
  ('00000000-0000-0000-0000-0000000000d3', 'Cliente en espera', 'TEST003', '00000000-0000-0000-0000-0000000000c3', true,
   'cliente-espera@reforme.local', '3000000003', '1990-01-01', 'Calle de prueba 3', 'Contacto Prueba', '3000000103'),
  ('00000000-0000-0000-0000-0000000000d4', 'Cliente sin plan en espera', 'TEST004', '00000000-0000-0000-0000-0000000000c4', true,
   'cliente-sin-plan-espera@reforme.local', '3000000004', '1990-01-01', 'Calle de prueba 4', 'Contacto Prueba', '3000000104');
insert into planes (id, nombre, precio, vigencia_dias, modalidad, clases_reformer, clases_mat)
  values ('00000000-0000-0000-0000-0000000000b2', 'Mat de test', 100000, 365, 'Mat', 0, 5);
insert into membresias (cliente_id, plan_id, inicio, vencimiento, importe)
  values ('00000000-0000-0000-0000-0000000000d3', '00000000-0000-0000-0000-0000000000b2', '2031-01-01', '2031-12-31', 100000);
insert into clases (id, tipo, fecha, hora_inicio, duracion_min, instructora_id, cupos) values
  ('00000000-0000-0000-0000-0000000000f5', 'Mat', '2031-05-05', '10:00', 50, '00000000-0000-0000-0000-0000000000e2', 1),
  ('00000000-0000-0000-0000-0000000000f6', 'Mat', '2031-05-06', '10:00', 50, '00000000-0000-0000-0000-0000000000e2', 1),
  ('00000000-0000-0000-0000-0000000000f7', 'Mat', '2031-05-07', '10:00', 50, '00000000-0000-0000-0000-0000000000e2', 8);
insert into reservas (clase_id, cliente_id) values
  ('00000000-0000-0000-0000-0000000000f5', '00000000-0000-0000-0000-0000000000d1'),
  ('00000000-0000-0000-0000-0000000000f6', '00000000-0000-0000-0000-0000000000d1');
-- d4 (sin plan) llegó antes a la lista: se la tiene que saltar.
insert into lista_espera (clase_id, cliente_id, creado_en)
  values ('00000000-0000-0000-0000-0000000000f5', '00000000-0000-0000-0000-0000000000d4', now() - interval '1 hour');

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}';
select is(
  unirme_lista_espera('00000000-0000-0000-0000-0000000000f5'), 2,
  'un cliente con plan se apunta a la lista de espera de una clase llena (y sabe su puesto)');
select throws_ok(
  $$select unirme_lista_espera('00000000-0000-0000-0000-0000000000f7')$$,
  'P0001', 'Hay cupo libre: puedes reservarla directamente.',
  'no hay lista de espera en una clase con cupo');
reset role;

-- Recepción quita a d1 de X: entra el primero de la lista que tiene clases.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
delete from reservas
  where clase_id = '00000000-0000-0000-0000-0000000000f5' and cliente_id = '00000000-0000-0000-0000-0000000000d1';
select results_eq(
  $$select cliente_id from reservas where clase_id = '00000000-0000-0000-0000-0000000000f5'$$,
  $$values ('00000000-0000-0000-0000-0000000000d3'::uuid)$$,
  'al liberarse un cupo entra solo el primero de la lista que tiene clases; a quien no, se lo salta');
select is(
  (select count(*)::int from lista_espera where clase_id = '00000000-0000-0000-0000-0000000000f5'), 0,
  'quien entra y quien se salta salen de la lista');
reset role;

-- d3 cambia X por Z, que está llena: no entra y X sigue suya.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}';
select throws_ok(
  $$select reprogramar_mi_reserva('00000000-0000-0000-0000-0000000000f5', '00000000-0000-0000-0000-0000000000f6')$$,
  'P0001', null,
  'reprogramar a una clase llena falla');
select ok(
  exists (select 1 from reservas where clase_id = '00000000-0000-0000-0000-0000000000f5'
                                    and cliente_id = '00000000-0000-0000-0000-0000000000d3'),
  'si la clase nueva no entra, la reserva original se queda');
select lives_ok(
  $$select reprogramar_mi_reserva('00000000-0000-0000-0000-0000000000f5', '00000000-0000-0000-0000-0000000000f7')$$,
  'reprogramar a una clase con cupo cambia la reserva de una vez');
select throws_ok(
  $$select mover_reserva(
      (select id from reservas where clase_id = '00000000-0000-0000-0000-0000000000f7'
                                 and cliente_id = '00000000-0000-0000-0000-0000000000d3'),
      '00000000-0000-0000-0000-0000000000f5')$$,
  '42501', null,
  'un cliente no mueve reservas: es de recepción');
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select lives_ok(
  $$select mover_reserva(
      (select id from reservas where clase_id = '00000000-0000-0000-0000-0000000000f7'
                                 and cliente_id = '00000000-0000-0000-0000-0000000000d3'),
      '00000000-0000-0000-0000-0000000000f5')$$,
  'recepción mueve a alguien de una clase a otra');
reset role;

-- Pagos (paso 6; desde nov 2026, siempre enteros) ------------------------------
-- El plan se cobra entero: `registrar_membresia` ya no acepta abonos.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select lives_ok(
  $$select registrar_membresia('00000000-0000-0000-0000-0000000000d2',
                               '00000000-0000-0000-0000-0000000000b1', 'Nequi')$$,
  'se vende un plan');
select is(
  (select count(*)::int from membresias_pendientes where cliente_id = '00000000-0000-0000-0000-0000000000d2'),
  0, 'vender un plan lo cobra entero: no deja nada pendiente');
select throws_ok(
  $$select registrar_membresia('00000000-0000-0000-0000-0000000000d2',
                               '00000000-0000-0000-0000-0000000000b1', 'Nequi', 30000)$$,
  '42883', null,
  'ya no se puede vender un plan con un abono');
reset role;

-- Una deuda de ANTES (de cuando había abonos) se sigue viendo y cobrando.
insert into membresias (id, cliente_id, plan_id, inicio, vencimiento, importe)
  values ('00000000-0000-0000-0000-00000000dd01', '00000000-0000-0000-0000-0000000000d2',
          '00000000-0000-0000-0000-0000000000b1', current_date + 800, current_date + 830, 100000);
insert into pagos (cliente_id, membresia_id, metodo, fecha, importe)
  values ('00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-00000000dd01',
          'Nequi', current_date, 30000);
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select is(
  (select pendiente from membresias_pendientes where membresia_id = '00000000-0000-0000-0000-00000000dd01'),
  70000, 'lo que falta de una deuda de antes sale en membresias_pendientes');
select throws_ok(
  $$insert into pagos (cliente_id, membresia_id, metodo, fecha, importe)
    select cliente_id, membresia_id, 'Nequi', current_date, 80000
    from membresias_pendientes where membresia_id = '00000000-0000-0000-0000-00000000dd01'$$,
  'P0001', null,
  'no se cobra más de lo que se debe');
select lives_ok(
  $$insert into pagos (cliente_id, membresia_id, metodo, fecha, importe)
    select cliente_id, membresia_id, 'Nequi', current_date, 70000
    from membresias_pendientes where membresia_id = '00000000-0000-0000-0000-00000000dd01'$$,
  'cobrar el resto salda la membresía');
reset role;

-- Un cliente no ve deudas (tampoco la suya: no lee los pagos).
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}';
select is((select count(*)::int from membresias_pendientes), 0, 'un cliente no ve los pagos pendientes');
reset role;

-- Dar de baja ---------------------------------------------------------------
-- Una clase futura con la cliente sin plan apuntada (sin sesión: sin ligar).
set local request.jwt.claims to '{}';
insert into clases (id, tipo, fecha, hora_inicio, duracion_min, instructora_id, cupos) values
  ('00000000-0000-0000-0000-00000000aa21', 'Mat', current_date + 40, '12:00', 50,
   '00000000-0000-0000-0000-0000000000e1', 8);
insert into reservas (clase_id, cliente_id)
  values ('00000000-0000-0000-0000-00000000aa21', '00000000-0000-0000-0000-0000000000d2');

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
-- (Tiene más reservas futuras de bloques anteriores: lo que importa es que
-- no le quede ninguna.)
select dar_de_baja('00000000-0000-0000-0000-0000000000d2', 'Se mudó');
select is(
  (select count(*)::int from reservas r join clases c on c.id = r.clase_id
    where r.cliente_id = '00000000-0000-0000-0000-0000000000d2'
      and not c.cancelada and c.fecha > current_date),
  0, 'dar de baja quita las reservas de clases que no han empezado');
select is(
  (select estado::text from clientes_vigentes where id = '00000000-0000-0000-0000-0000000000d2'),
  'De baja', 'un cliente de baja sale «De baja» aunque tenga plan');
select throws_ok(
  $$insert into reservas (clase_id, cliente_id)
    values ('00000000-0000-0000-0000-00000000aa21', '00000000-0000-0000-0000-0000000000d2')$$,
  'P0001', 'Ese cliente está dado de baja: reactívalo antes.',
  'un cliente de baja no puede reservar');
select throws_ok(
  $$select registrar_membresia('00000000-0000-0000-0000-0000000000d2',
                               '00000000-0000-0000-0000-0000000000b1', 'Nequi')$$,
  'P0001', 'Ese cliente está dado de baja: reactívalo antes.',
  'a un cliente de baja no se le vende un plan');
select lives_ok(
  $$select reactivar_cliente('00000000-0000-0000-0000-0000000000d2')$$,
  'reactivar a un cliente de baja');
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}';
select throws_ok(
  $$select dar_de_baja('00000000-0000-0000-0000-0000000000c1', '')$$,
  '42501', null,
  'un cliente no se da de baja (ni a sí mismo) desde la API');
reset role;

-- Correo obligatorio y único ---------------------------------------------------
select throws_ok(
  $$insert into clientes (nombre, identificacion, acepta_terminos) values ('Sin correo', 'TEST099', true)$$,
  'P0001', 'El correo del cliente es obligatorio.',
  'un cliente nuevo no se crea sin correo');
select throws_ok(
  $$insert into clientes (nombre, identificacion, correo, acepta_terminos)
    values ('Correo repetido', 'TEST098', 'Cliente-Con-Plan@Reforme.Local', true)$$,
  '23505', null,
  'dos clientes no comparten correo (sin distinguir mayúsculas)');

-- Registro: la tabla de intentos solo la usa el servidor (service_role).
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select throws_ok($$select count(*) from intentos_registro$$, '42501', null,
  'ni Administración lee los intentos de registro (solo el servidor)');
reset role;

-- Dirección: si viene, es texto de verdad y con tope.
select throws_ok(
  $$update clientes set direccion = '   ' where id = '00000000-0000-0000-0000-0000000000d1'$$,
  '23514', null,
  'una dirección en blanco no se guarda');
select lives_ok(
  $$update clientes set direccion = 'Cra 1 #27-50, Multiplaza Chaira' where id = '00000000-0000-0000-0000-0000000000d1'$$,
  'una dirección normal se guarda');

-- Registro web: con cuenta, la ficha llega completa ---------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000c5', 'web-incompleto@reforme.local'),
  ('00000000-0000-0000-0000-0000000000c6', 'web-menor@reforme.local');
select throws_ok(
  $$insert into clientes (nombre, identificacion, cuenta_id, correo, telefono)
    values ('Web Incompleto', 'TEST005', '00000000-0000-0000-0000-0000000000c5',
            'web-incompleto@reforme.local', '3000000005')$$,
  '23514', null,
  'un cliente con cuenta web sin fecha, dirección ni emergencia no entra');
select throws_ok(
  $$insert into clientes (nombre, tipo_identificacion, identificacion, cuenta_id, correo, telefono,
                          fecha_nacimiento, direccion, emergencia_nombre, emergencia_telefono)
    values ('Web Menor', 'T.I.', 'TEST006', '00000000-0000-0000-0000-0000000000c6',
            'web-menor@reforme.local', '3000000006', current_date - interval '15 years',
            'Calle de prueba 6', 'Contacto Prueba', '3000000106')$$,
  '23514', 'Un menor de edad necesita los datos de su acudiente.',
  'un menor con cuenta web sin acudiente no entra');
select lives_ok(
  $$insert into clientes (nombre, identificacion, correo) values ('Alta de mostrador', 'TEST007', 'mostrador@reforme.local')$$,
  -- Desde `20261018120000_correo_obligatorio` el correo es obligatorio también
  -- en recepción; la dirección sigue siendo solo del registro web.
  'el alta de recepción (sin cuenta) puede ir sin dirección, pero con correo');

-- Descuentos de los planes (oct 2026) -----------------------------------------
-- Un porcentaje y, opcional, hasta cuándo. `registrar_membresia` cobra el
-- precio con descuento mientras esté vigente; el de siempre cuando caduca.
insert into planes (id, nombre, precio, vigencia_dias, modalidad, clases_reformer, clases_mat, descuento_pct)
  values ('00000000-0000-0000-0000-0000000000b5', 'Plan con descuento', 100000, 30, 'Mat', 0, 2, 20);
insert into planes (id, nombre, precio, vigencia_dias, modalidad, clases_reformer, clases_mat, descuento_pct, descuento_hasta)
  values ('00000000-0000-0000-0000-0000000000b6', 'Descuento caducado', 100000, 30, 'Mat', 0, 2, 20, current_date - 1);
insert into clientes (id, nombre, identificacion, correo, telefono) values
  ('00000000-0000-0000-0000-0000000000d5', 'Cliente descuento', 'TEST020', 'descuento@reforme.local', '3000000020'),
  ('00000000-0000-0000-0000-0000000000d6', 'Cliente caducado', 'TEST021', 'caducado@reforme.local', '3000000021');

-- Plan destacado (nov 2026): uno solo; marcar otro apaga el anterior.
update planes set destacado = true where id = '00000000-0000-0000-0000-0000000000b5';
update planes set destacado = true where id = '00000000-0000-0000-0000-0000000000b6';
select is(
  (select array_agg(id::text) from planes where destacado),
  array['00000000-0000-0000-0000-0000000000b6'],
  'marcar un plan como destacado apaga el anterior: nunca hay dos');
select lives_ok(
  $$insert into planes (nombre, precio, vigencia_dias, modalidad, clases_reformer, clases_mat, destacado)
    values ('Nuevo destacado', 100000, 30, 'Mat', 0, 2, true)$$,
  'crear un plan ya destacado también apaga el anterior');
select is((select count(*)::int from planes where destacado), 1, 'sigue habiendo un solo destacado');
update planes set destacado = false where destacado;

select throws_ok(
  $$update planes set descuento_pct = null, descuento_hasta = current_date + 5
    where id = '00000000-0000-0000-0000-0000000000b5'$$,
  '23514', null,
  'una fecha de fin sin porcentaje no se guarda');
select throws_ok(
  $$update planes set descuento_pct = 95 where id = '00000000-0000-0000-0000-0000000000b5'$$,
  '23514', null,
  'un descuento de más del 90 % no se guarda');

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select lives_ok(
  $$select registrar_membresia('00000000-0000-0000-0000-0000000000d5',
      '00000000-0000-0000-0000-0000000000b5', 'Efectivo')$$,
  'Administración vende un plan con descuento');
select lives_ok(
  $$select registrar_membresia('00000000-0000-0000-0000-0000000000d6',
      '00000000-0000-0000-0000-0000000000b6', 'Efectivo')$$,
  'y uno cuyo descuento ya caducó');
reset role;
select is(
  (select importe from membresias where cliente_id = '00000000-0000-0000-0000-0000000000d5'),
  80000,
  'con el descuento vigente se cobra el precio rebajado (y es lo que queda escrito)');
select is(
  (select importe from membresias where cliente_id = '00000000-0000-0000-0000-0000000000d6'),
  100000,
  'con el descuento caducado se cobra el precio de siempre');

-- Pocas clases (oct 2026) ------------------------------------------------------
-- El cliente del descuento tiene hoy un plan Mat de 2 clases sin usar: sale.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select is(
  (select quedan_reformer + quedan_mat from clientes_pocas_clases(2)
   where cliente_id = '00000000-0000-0000-0000-0000000000d5'),
  2,
  'a quien le quedan 2 clases sale en «Pocas clases», con cuántas le quedan');
reset role;
-- Ya renovó (otra membresía que empieza después): avisarle sobra.
insert into membresias (cliente_id, plan_id, inicio, vencimiento, importe)
  values ('00000000-0000-0000-0000-0000000000d5', '00000000-0000-0000-0000-0000000000b5',
          current_date + 31, current_date + 61, 80000);
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select is(
  (select count(*)::integer from clientes_pocas_clases(2)
   where cliente_id = '00000000-0000-0000-0000-0000000000d5'),
  0,
  'quien ya renovó no sale en «Pocas clases»');
reset role;
-- Un cliente con sesión no ve la lista (devuelve vacío, no la de nadie).
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}';
select is(
  (select count(*)::integer from clientes_pocas_clases(90)),
  0,
  'un cliente no ve a quién le quedan pocas clases');
reset role;

-- Campaña de apertura por tramos (nov 2026) ------------------------------------
-- Tramos pequeños para poder agotarlos: 2 al 15 %, 1 al 10 % (meta 3).
-- Solo la primera membresía de cada cliente (y, como todo plan, pagada
-- entera); los descuentos no se suman. (La concurrencia —dos ventas a la vez en el límite de un
-- tramo— la cubre el candado consultivo; no se puede probar en una sola
-- transacción.)
select throws_ok(
  $$insert into campanas (nombre, desde, hasta) values ('Al revés', current_date, current_date - 1)$$,
  '23514', null,
  'una campaña no puede acabar antes de empezar');

insert into campanas (id, nombre, desde, hasta, inicio_membresias)
  values ('00000000-0000-0000-0000-0000000000f7', 'Apertura de test', current_date - 1, current_date + 6,
          current_date + 10);
insert into campana_tramos (campana_id, orden, cupos, descuento_pct) values
  ('00000000-0000-0000-0000-0000000000f7', 1, 2, 15),
  ('00000000-0000-0000-0000-0000000000f7', 2, 1, 10);

select throws_ok(
  $$insert into campanas (nombre, desde, hasta) values ('Encima', current_date + 3, current_date + 20)$$,
  '23P01', null,
  'dos campañas no pueden coincidir en el tiempo');

insert into planes (id, nombre, precio, vigencia_dias, modalidad, clases_reformer, clases_mat)
  values ('00000000-0000-0000-0000-0000000000b7', 'Plan campaña', 100000, 30, 'Mat', 0, 4);
insert into clientes (id, nombre, identificacion, correo, telefono) values
  ('00000000-0000-0000-0000-0000000000a7', 'Campaña uno',    'TEST031', 'campana1@reforme.local', '3000000031'),
  ('00000000-0000-0000-0000-0000000000a8', 'Campaña dos',    'TEST032', 'campana2@reforme.local', '3000000032'),
  ('00000000-0000-0000-0000-0000000000a9', 'Campaña tres',   'TEST033', 'campana3@reforme.local', '3000000033'),
  ('00000000-0000-0000-0000-0000000000aa', 'Campaña cuatro', 'TEST034', 'campana4@reforme.local', '3000000034');

-- La web pública (sin sesión) ve las cifras.
set local role anon;
select results_eq(
  $$select vendidas, meta, tramo_orden, tramo_pct, quedan_en_tramo from estado_campana()$$,
  $$values (0, 3, 1, 15, 2)$$,
  'sin sesión se ve el estado de la campaña: 0 de 3, tramo del 15 %, quedan 2');
reset role;

-- Una instructora no monta campañas.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}';
select throws_ok(
  $$insert into campanas (nombre, desde, hasta) values ('Mía', current_date + 30, current_date + 31)$$,
  '42501', null,
  'solo Administración crea campañas');
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
-- Primera venta, sobre un plan con su propio −20 %: no se suman.
select registrar_membresia('00000000-0000-0000-0000-0000000000a7',
  '00000000-0000-0000-0000-0000000000b5', 'Efectivo');
select registrar_membresia('00000000-0000-0000-0000-0000000000a8',
  '00000000-0000-0000-0000-0000000000b7', 'Nequi');
select registrar_membresia('00000000-0000-0000-0000-0000000000a9',
  '00000000-0000-0000-0000-0000000000b7', 'Efectivo');
select registrar_membresia('00000000-0000-0000-0000-0000000000aa',
  '00000000-0000-0000-0000-0000000000b7', 'Efectivo');
-- Ya tenía plan (la semilla de este test): renovar no es «primera».
select registrar_membresia('00000000-0000-0000-0000-0000000000d1',
  '00000000-0000-0000-0000-0000000000b7', 'Efectivo');
-- Renovación de quien entró en la campaña: precio normal.
select registrar_membresia('00000000-0000-0000-0000-0000000000a7',
  '00000000-0000-0000-0000-0000000000b7', 'Efectivo');
reset role;

select results_eq(
  $$select importe, campana_pct, inicio from membresias
    where cliente_id = '00000000-0000-0000-0000-0000000000a7' and campana_id is not null$$,
  $$values (85000, 15, current_date + 10)$$,
  'la 1ª venta lleva el 15 % sobre el precio de lista (sin sumar el del plan) y empieza el día fijado');
select is(
  (select campana_pct from membresias where cliente_id = '00000000-0000-0000-0000-0000000000a8'),
  15,
  'la 2ª venta, todavía al 15 %');
select results_eq(
  $$select importe, campana_pct from membresias
    where cliente_id = '00000000-0000-0000-0000-0000000000a9'$$,
  $$values (90000, 10)$$,
  'la 3ª venta ya cae en el tramo del 10 %');
select results_eq(
  $$select importe, campana_id is null from membresias
    where cliente_id = '00000000-0000-0000-0000-0000000000aa'$$,
  $$values (100000, true)$$,
  'con los cupos agotados se cobra el precio normal');
select is(
  (select count(*)::integer from membresias
   where cliente_id = '00000000-0000-0000-0000-0000000000d1' and campana_id is not null),
  0,
  'quien ya tenía un plan no entra en la campaña');
select results_eq(
  $$select importe, campana_id is null from membresias
    where cliente_id = '00000000-0000-0000-0000-0000000000a7' and plan_id = '00000000-0000-0000-0000-0000000000b7'$$,
  $$values (100000, true)$$,
  'renovar después de la campaña es precio normal');
select results_eq(
  $$select vendidas, tramo_orden is null, quedan_en_tramo is null from estado_campana()$$,
  $$values (3, true, true)$$,
  'agotada: 3 de 3 y sin tramo');
select throws_ok(
  $$insert into membresias (cliente_id, plan_id, inicio, vencimiento, importe, campana_id, campana_pct)
    values ('00000000-0000-0000-0000-0000000000a8', '00000000-0000-0000-0000-0000000000b7',
            current_date + 60, current_date + 90, 85000, '00000000-0000-0000-0000-0000000000f7', 15)$$,
  '23505', null,
  'un cliente no ocupa dos cupos de la misma campaña');

-- Guardar la campaña desde Configuración: campaña y tramos de una vez.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select lives_ok(
  $$select guardar_campana('00000000-0000-0000-0000-0000000000f7', 'Apertura ampliada',
      current_date - 1, current_date + 6, null, '[{"cupos": 5, "pct": 20}]')$$,
  'Administración edita la campaña y le cambia los tramos');
select results_eq(
  $$select nombre, vendidas, meta, tramo_pct, quedan_en_tramo from estado_campana()$$,
  $$values ('Apertura ampliada'::text, 3, 5, 20, 2)$$,
  'los tramos nuevos sustituyen a los viejos y lo vendido sigue contando');

-- Planes que no entran en la campaña (nov 2026) ------------------------------
-- Se excluye «Plan con descuento» (b5, con su propio −20 %).
insert into clientes (id, nombre, identificacion, correo, telefono) values
  ('00000000-0000-0000-0000-0000000000ab', 'Campaña cinco', 'TEST035', 'campana5@reforme.local', '3000000035');
select lives_ok(
  $$select guardar_campana('00000000-0000-0000-0000-0000000000f7', 'Apertura ampliada',
      current_date - 1, current_date + 6, null, '[{"cupos": 5, "pct": 20}]',
      array['00000000-0000-0000-0000-0000000000b5']::uuid[])$$,
  'Administración deja un plan fuera de la campaña');
select is(
  (select planes_excluidos from estado_campana()),
  array['00000000-0000-0000-0000-0000000000b5']::uuid[],
  'el estado de la campaña dice qué planes no entran');
-- Primera compra: el plan excluido. Precio de siempre (su −20 %) y no gasta cupo.
select registrar_membresia('00000000-0000-0000-0000-0000000000ab',
  '00000000-0000-0000-0000-0000000000b5', 'Efectivo');
select results_eq(
  $$select m.importe, m.campana_id is null, e.vendidas
      from membresias m, estado_campana() e
     where m.cliente_id = '00000000-0000-0000-0000-0000000000ab'$$,
  $$values (80000, true, 3)$$,
  'un plan excluido se cobra a su precio de siempre y no gasta cupo');
-- Después, un plan que SÍ entra: comprar el excluido no le quitó el derecho.
select registrar_membresia('00000000-0000-0000-0000-0000000000ab',
  '00000000-0000-0000-0000-0000000000b7', 'Efectivo');
select results_eq(
  $$select importe, campana_pct from membresias
     where cliente_id = '00000000-0000-0000-0000-0000000000ab' and campana_id is not null$$,
  $$values (80000, 20)$$,
  'quien solo compró planes excluidos sigue teniendo derecho al descuento');
select is((select vendidas from estado_campana()), 4, 'esa venta sí gasta cupo');
select throws_ok(
  $$select guardar_campana('00000000-0000-0000-0000-0000000000f7', 'Apertura ampliada',
      current_date - 1, current_date + 6, null, '[{"cupos": 5, "pct": 20}]',
      (select array_agg(id) from planes where se_vende))$$,
  'P0001', 'Marca al menos un plan que entre en la campaña.',
  'una campaña sin ningún plan dentro no se guarda');
select lives_ok(
  $$select guardar_campana('00000000-0000-0000-0000-0000000000f7', 'Apertura ampliada',
      current_date - 1, current_date + 6, null, '[{"cupos": 5, "pct": 20}]')$$,
  'editar sin exclusiones vuelve a dejar entrar todos los planes');
select is((select cardinality(planes_excluidos) from estado_campana()), 0,
  'al editar, las exclusiones nuevas sustituyen a las viejas');
select throws_ok(
  $$select guardar_campana('00000000-0000-0000-0000-0000000000f7', 'Sin tramos',
      current_date - 1, current_date + 6, null, '[]')$$,
  'P0001', null,
  'una campaña sin tramos no se guarda');
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}';
select throws_ok(
  $$select guardar_campana(null, 'De la instructora', current_date + 40, current_date + 41, null,
      '[{"cupos": 5, "pct": 20}]')$$,
  '42501', null,
  'solo Administración guarda campañas');
reset role;

-- Terminar ahora: la campaña se marca cerrada y deja de contar.
select lives_ok(
  $$update campanas set cerrada = true, hasta = current_date - 1
    where id = '00000000-0000-0000-0000-0000000000f7'$$,
  'terminar una campaña con ventas');
select is((select count(*)::integer from estado_campana()), 0,
  'una campaña cerrada ya no se aplica al cobrar');
-- El caso que fallaba (7 nov 2026): la nueva empieza HOY, justo después de la
-- cerrada, y se termina el mismo día. Antes se movía su primer día a ayer y
-- chocaba con la anterior.
select lives_ok(
  $$insert into campanas (id, nombre, desde, hasta)
    values ('00000000-0000-0000-0000-0000000000f8', 'Segunda campaña', current_date - 1, current_date + 6)$$,
  'tras cerrar una, se abre otra en sus mismas fechas');
select lives_ok(
  $$update campanas set cerrada = true, hasta = desde
    where id = '00000000-0000-0000-0000-0000000000f8'$$,
  'y se puede terminar aunque sus fechas coincidan con la cerrada');
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select throws_ok(
  $$select guardar_campana('00000000-0000-0000-0000-0000000000f8', 'Reabierta',
      current_date, current_date + 6, null, '[{"cupos": 5, "pct": 20}]')$$,
  'P0002', null,
  'una campaña terminada no se edita');
reset role;

-- La instructora no lee fichas de clientes (nov 2026) ----------------------------
-- Ni por la pantalla ni pidiendo directamente a la API: solo los NOMBRES de
-- quien va a sus clases, con `nombres_en_mis_clases`.
set local request.jwt.claims to '{}';
insert into clases (id, tipo, fecha, hora_inicio, duracion_min, instructora_id, cupos) values
  ('00000000-0000-0000-0000-00000000aa0c', 'Mat', '2019-11-05', '09:00', 50, '00000000-0000-0000-0000-0000000000e2', 8);
insert into reservas (clase_id, cliente_id) values
  ('00000000-0000-0000-0000-00000000aa0c', '00000000-0000-0000-0000-0000000000d2');

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}';
select is((select count(*)::integer from clientes), 0, 'la instructora no lee ninguna ficha de cliente');
select is((select count(*)::integer from clientes_vigentes), 0, 'ni la vista de clientes');
select is((select count(*)::integer from membresias), 0, 'ni las membresías');
select throws_ok(
  $$select * from saldo_clases('00000000-0000-0000-0000-0000000000d1')$$,
  '42501', null, 'ni el saldo de clases de un cliente');
select throws_ok(
  $$select * from disponibles_para('2031-03-03', 'Mat')$$,
  '42501', null, 'ni cuántas clases le quedan a cada cliente');
select is((select count(*)::integer from clientes_pocas_clases(90)), 0,
  'ni la lista de quién tiene pocas clases');
select is(
  (select nombre from nombres_en_mis_clases('2019-01-01', '2020-12-31')
    where cliente_id = '00000000-0000-0000-0000-0000000000d1'
      and clase_id = '00000000-0000-0000-0000-00000000aa09'),
  'Cliente con plan',
  'sí ve el nombre de quien va a SUS clases');
select is(
  (select count(*)::integer from nombres_en_mis_clases('2019-01-01', '2020-12-31')
    where cliente_id = '00000000-0000-0000-0000-0000000000d2'),
  0,
  'no ve quién va a las clases de otra instructora');
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}';
select is((select count(*)::integer from nombres_en_mis_clases('2019-01-01', '2020-12-31')), 2,
  'la otra instructora ve a quien va a su clase y a la que da de segunda');
-- El caso que se coló al principio: la misma alumna va a una clase suya (aa0b)
-- y a otra que no da (aa09). Su nombre sale solo en la suya.
select is(
  (select count(*)::integer from nombres_en_mis_clases('2019-01-01', '2020-12-31')
    where clase_id = '00000000-0000-0000-0000-00000000aa09'),
  0,
  'una alumna suya no sale con nombre en la clase de otra instructora');
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select ok((select count(*) from clientes where id in ('00000000-0000-0000-0000-0000000000d1',
                                                      '00000000-0000-0000-0000-0000000000d2')) = 2,
  'Administración sigue leyendo las fichas');
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}';
select is((select count(*)::integer from nombres_en_mis_clases('2019-01-01', '2031-12-31')), 0,
  'un cliente no saca nombres de nadie');
reset role;

set local role anon;
select throws_ok(
  $$select * from nombres_en_mis_clases('2019-01-01', '2031-12-31')$$,
  '42501', null, 'sin sesión no se llama');
reset role;

-- Registros sin plan: se borran solos a los 10 días -------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000001f1', 'viejo-sin-nada@reforme.local'),
  ('00000000-0000-0000-0000-0000000001f2', 'viejo-del-equipo@reforme.local');
insert into equipo (id, nombre, correo, rol, cuenta_id) values
  ('00000000-0000-0000-0000-0000000001e1', 'Viejo del equipo', 'viejo-del-equipo@reforme.local', 'Recepción',
   '00000000-0000-0000-0000-0000000001f2');
insert into clientes (id, nombre, identificacion, cuenta_id, acepta_terminos, correo, telefono,
                      fecha_nacimiento, direccion, emergencia_nombre, emergencia_telefono, creado_en) values
  ('00000000-0000-0000-0000-0000000001d1', 'Viejo sin nada', 'TESTB01', '00000000-0000-0000-0000-0000000001f1', true,
   'viejo-sin-nada@reforme.local', '3000000201', '1990-01-01', 'Calle de prueba 1', 'Contacto Prueba', '3000000301',
   now() - interval '11 days'),
  ('00000000-0000-0000-0000-0000000001d2', 'Viejo del equipo', 'TESTB02', '00000000-0000-0000-0000-0000000001f2', true,
   'viejo-del-equipo@reforme.local', '3000000202', '1990-01-01', 'Calle de prueba 2', 'Contacto Prueba', '3000000302',
   now() - interval '11 days');
insert into clientes (id, nombre, identificacion, correo, creado_en, baja) values
  ('00000000-0000-0000-0000-0000000001d3', 'Reciente sin nada', 'TESTB03', 'reciente@reforme.local', now() - interval '9 days', null),
  ('00000000-0000-0000-0000-0000000001d4', 'Viejo con plan', 'TESTB04', 'viejo-plan@reforme.local', now() - interval '40 days', null),
  ('00000000-0000-0000-0000-0000000001d5', 'Viejo de baja', 'TESTB05', 'viejo-baja@reforme.local', now() - interval '40 days', current_date);
insert into membresias (cliente_id, plan_id, inicio, vencimiento, importe)
  values ('00000000-0000-0000-0000-0000000001d4', '00000000-0000-0000-0000-0000000000b1',
          '2020-01-01', '2020-01-30', 100000);

select borrar_registros_sin_plan(10);

select is((select array_agg(id::text order by id) from clientes where id in (
    '00000000-0000-0000-0000-0000000001d1', '00000000-0000-0000-0000-0000000001d2',
    '00000000-0000-0000-0000-0000000001d3', '00000000-0000-0000-0000-0000000001d4',
    '00000000-0000-0000-0000-0000000001d5')),
  array['00000000-0000-0000-0000-0000000001d3', '00000000-0000-0000-0000-0000000001d4',
        '00000000-0000-0000-0000-0000000001d5'],
  'a los 10 días se borran las fichas sin plan; no las recientes, ni las que compraron, ni las de baja');
select ok(not exists (select 1 from auth.users where id = '00000000-0000-0000-0000-0000000001f1'),
  'con la ficha se borra su cuenta web');
select ok(exists (select 1 from auth.users where id = '00000000-0000-0000-0000-0000000001f2'),
  'la cuenta de alguien del equipo se conserva');
select ok(exists (select 1 from clientes where id = '00000000-0000-0000-0000-0000000000d2'),
  'un cliente sin plan registrado hoy no se toca');

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select throws_ok($$select borrar_registros_sin_plan(10)$$, '42501', null,
  'ni Administración la llama desde la API');
reset role;
set local role anon;
select throws_ok($$select borrar_registros_sin_plan(10)$$, '42501', null, 'sin sesión tampoco');
reset role;


-- Actividad de reservas (nov 2026) --------------------------------------------
-- d8 reserva, cambia y otra clienta (d9) entra sola desde la lista de espera.
-- Clases de Mat en febrero de 2032: g1 (1 cupo, instructora e1) y g2 (8, e2).
set local request.jwt.claims to '{}';
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000002c8', 'actividad-uno@reforme.local'),
  ('00000000-0000-0000-0000-0000000002c9', 'actividad-dos@reforme.local');
insert into clientes (id, nombre, identificacion, cuenta_id, acepta_terminos,
                      correo, telefono, fecha_nacimiento, direccion, emergencia_nombre, emergencia_telefono) values
  ('00000000-0000-0000-0000-0000000002d8', 'Clienta actividad', 'TESTC08', '00000000-0000-0000-0000-0000000002c8', true,
   'actividad-uno@reforme.local', '3000000408', '1990-01-01', 'Calle de prueba 8', 'Contacto Prueba', '3000000508'),
  ('00000000-0000-0000-0000-0000000002d9', 'Clienta en espera', 'TESTC09', '00000000-0000-0000-0000-0000000002c9', true,
   'actividad-dos@reforme.local', '3000000409', '1990-01-01', 'Calle de prueba 9', 'Contacto Prueba', '3000000509');
insert into membresias (cliente_id, plan_id, inicio, vencimiento, importe) values
  ('00000000-0000-0000-0000-0000000002d8', '00000000-0000-0000-0000-0000000000b2', '2032-01-01', '2032-12-31', 100000),
  ('00000000-0000-0000-0000-0000000002d9', '00000000-0000-0000-0000-0000000000b2', '2032-01-01', '2032-12-31', 100000);
insert into clases (id, tipo, fecha, hora_inicio, duracion_min, instructora_id, cupos) values
  ('00000000-0000-0000-0000-0000000002f1', 'Mat', '2032-02-02', '10:00', 50, '00000000-0000-0000-0000-0000000000e1', 1),
  ('00000000-0000-0000-0000-0000000002f2', 'Mat', '2032-02-03', '10:00', 50, '00000000-0000-0000-0000-0000000000e2', 8);

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000002c8","role":"authenticated"}';
select reservar_mi_clase('00000000-0000-0000-0000-0000000002f1');
reset role;

select results_eq(
  $$select tipo::text, origen::text, hecho_por, hecho_por_nombre, cliente_nombre
    from actividad_reservas where cliente_id = '00000000-0000-0000-0000-0000000002d8'$$,
  $$values ('Reservó', 'Cliente', '00000000-0000-0000-0000-0000000002c8'::uuid, 'Clienta actividad', 'Clienta actividad')$$,
  'reservar desde la web deja un aviso: reservó, el cliente, quién');

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000002c9","role":"authenticated"}';
select unirme_lista_espera('00000000-0000-0000-0000-0000000002f1');
reset role;

-- Administración abre la campana: lo anterior queda visto.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select marcar_actividad_vista();
select is(actividad_sin_ver(), 0, 'después de mirar la actividad no queda nada sin ver');
reset role;

-- d8 cambia g1 por g2: el cupo de g1 se libera y entra d9 desde la lista.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000002c8","role":"authenticated"}';
select reprogramar_mi_reserva('00000000-0000-0000-0000-0000000002f1', '00000000-0000-0000-0000-0000000002f2');
select is((select count(*)::int from actividad_reservas), 0, 'un cliente no lee la actividad (ni la suya)');
reset role;

select results_eq(
  $$select tipo::text, origen::text, anterior_clase_id, clase_id
    from actividad_reservas where cliente_id = '00000000-0000-0000-0000-0000000002d8' order by creado_en$$,
  $$values ('Reservó', 'Cliente', null::uuid, '00000000-0000-0000-0000-0000000002f1'::uuid),
           ('Cambió',  'Cliente', '00000000-0000-0000-0000-0000000002f1'::uuid, '00000000-0000-0000-0000-0000000002f2'::uuid)$$,
  'reprogramar es UN aviso «cambió», con la clase de antes y la nueva (no un «canceló» y un «reservó»)');
select results_eq(
  $$select tipo::text, origen::text, hecho_por from actividad_reservas
    where cliente_id = '00000000-0000-0000-0000-0000000002d9'$$,
  $$values ('Reservó', 'Lista de espera', null::uuid)$$,
  'quien entra solo desde la lista de espera sale como «lista de espera», no como quien liberó el cupo');

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select is(actividad_sin_ver(), 2, 'la campana cuenta lo que llegó después de mirar');
delete from reservas
  where clase_id = '00000000-0000-0000-0000-0000000002f1' and cliente_id = '00000000-0000-0000-0000-0000000002d9';
select results_eq(
  $$select tipo::text, origen::text, hecho_por_nombre from actividad_reservas
    where cliente_id = '00000000-0000-0000-0000-0000000002d9' order by creado_en desc limit 1$$,
  $$values ('Canceló', 'Equipo', 'Admin test')$$,
  'quitar a alguien desde el panel dice quién del equipo fue');
select is(actividad_sin_ver(), 2, 'lo que hace uno mismo no le suma en la campana');
select throws_ok(
  $$insert into actividad_reservas (tipo, origen, cliente_id, cliente_nombre, clase_fecha, clase_hora, clase_tipo)
    values ('Reservó', 'Cliente', '00000000-0000-0000-0000-0000000002d8', 'Falso', '2032-02-02', '10:00', 'Mat')$$,
  '42501', null, 'ni Administración escribe avisos a mano: solo los triggers');
reset role;

-- La instructora: solo lo de sus clases.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}';
select is(
  (select count(*)::int from actividad_reservas
    where cliente_id in ('00000000-0000-0000-0000-0000000002d8', '00000000-0000-0000-0000-0000000002d9')),
  4, 'la instructora de g1 ve los cuatro movimientos que tocan su clase (también el cambio que sale de ella)');
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}';
select results_eq(
  $$select tipo::text from actividad_reservas
    where cliente_id in ('00000000-0000-0000-0000-0000000002d8', '00000000-0000-0000-0000-0000000002d9')$$,
  $$values ('Cambió')$$,
  'la de g2 solo ve el cambio que llega a la suya');
reset role;

select is(
  (select count(*)::int from actividad_reservas where clase_id = '00000000-0000-0000-0000-0000000000f6'),
  0, 'lo que se carga sin sesión (semilla, restaurar una copia) no deja aviso');

set local role anon;
select is((select count(*)::int from actividad_reservas), 0, 'sin sesión no se lee nada');
select throws_ok($$select marcar_actividad_vista()$$, '42501', null, 'sin sesión no se marca nada como visto');
reset role;

-- Corregir un cobro (dic 2026) ---------------------------------------------------
-- Un plan vendido por fuera con descuento: Administración baja el cobro y la
-- membresía baja con él, para que no quede «debiendo» el descuento.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000cc01', 'recepcion-cobros@reforme.local');
insert into perfiles (id, nombre, rol)
  values ('00000000-0000-0000-0000-00000000cc01', 'Recepción cobros', 'Recepción');
insert into clientes (id, nombre, identificacion, correo, acepta_terminos) values
  ('00000000-0000-0000-0000-00000000cc02', 'Cliente cobros', 'TEST301', 'cliente-cobros@reforme.local', true);
insert into membresias (id, cliente_id, plan_id, inicio, vencimiento, importe) values
  ('00000000-0000-0000-0000-00000000cc03', '00000000-0000-0000-0000-00000000cc02',
   '00000000-0000-0000-0000-0000000000b1', current_date, current_date + 29, 100000),
  ('00000000-0000-0000-0000-00000000cc04', '00000000-0000-0000-0000-00000000cc02',
   '00000000-0000-0000-0000-0000000000b1', current_date + 30, current_date + 59, 100000);
insert into pagos (id, cliente_id, membresia_id, metodo, fecha, importe) values
  ('00000000-0000-0000-0000-00000000cc05', '00000000-0000-0000-0000-00000000cc02',
   '00000000-0000-0000-0000-00000000cc03', 'Efectivo', current_date, 100000),
  -- Esta membresía quedó debiendo la mitad (abonos de antes de nov 2026).
  ('00000000-0000-0000-0000-00000000cc06', '00000000-0000-0000-0000-00000000cc02',
   '00000000-0000-0000-0000-00000000cc04', 'Efectivo', current_date, 50000);

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000cc01","role":"authenticated"}';
select throws_ok(
  $$select corregir_cobro('00000000-0000-0000-0000-00000000cc05', 85000, 'Efectivo', current_date, 'Descuento')$$,
  '42501', null, 'Recepción no corrige cobros');
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}';
select throws_ok(
  $$select corregir_cobro('00000000-0000-0000-0000-00000000cc05', 1, 'Efectivo', current_date, 'Descuento')$$,
  '42501', null, 'un cliente no corrige cobros');
reset role;

set local role anon;
select throws_ok(
  $$select corregir_cobro('00000000-0000-0000-0000-00000000cc05', 1, 'Efectivo', current_date, 'Descuento')$$,
  '42501', null, 'sin sesión no se corrige nada');
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select throws_ok(
  $$select corregir_cobro('00000000-0000-0000-0000-00000000cc05', 85000, 'Efectivo', current_date, '  ')$$,
  '22023', null, 'sin motivo no se corrige');
select throws_ok(
  $$select corregir_cobro('00000000-0000-0000-0000-00000000cc05', -1, 'Efectivo', current_date, 'Descuento')$$,
  '22023', null, 'un cobro no queda en negativo');
-- La API sigue sin poder tocar un pago directamente, ni siquiera Administración.
update pagos set importe = 1 where id = '00000000-0000-0000-0000-00000000cc05';
select lives_ok(
  $$select corregir_cobro('00000000-0000-0000-0000-00000000cc05', 85000, 'Transferencia', current_date,
                          'Descuento del 15 % por fuera')$$,
  'Administración corrige un cobro');
select lives_ok(
  $$select corregir_cobro('00000000-0000-0000-0000-00000000cc06', 40000, 'Efectivo', current_date,
                          'Descuento de 10.000')$$,
  'Administración corrige un abono de una membresía con deuda');
select lives_ok(
  $$select corregir_cobro('00000000-0000-0000-0000-00000000cc05', 80000, 'Transferencia', current_date,
                          'Era el 20 %')$$,
  'se puede corregir dos veces');
reset role;

select results_eq(
  $$select importe, importe_original, metodo::text, corregido_motivo, corregido_por
    from pagos where id = '00000000-0000-0000-0000-00000000cc05'$$,
  $$values (80000, 100000, 'Transferencia', 'Era el 20 %', '00000000-0000-0000-0000-0000000000a1'::uuid)$$,
  'el cobro guarda lo que se registró la PRIMERA vez, el motivo y quién lo corrigió (y un UPDATE directo no hizo nada)');
select is(
  (select importe from membresias where id = '00000000-0000-0000-0000-00000000cc03'), 80000,
  'la membresía pagada entera baja con el cobro: no queda debiendo el descuento');
select is(
  (select importe - 40000 from membresias where id = '00000000-0000-0000-0000-00000000cc04'), 50000,
  'una membresía con deuda conserva la misma deuda');

-- Un plan regalado: el cobro se corrige a $0 y la membresía queda en $0.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select lives_ok(
  $$select corregir_cobro('00000000-0000-0000-0000-00000000cc05', 0, 'Otro', current_date, 'Cortesía')$$,
  'un cobro se puede corregir a $0 (plan regalado)');
reset role;
select is(
  (select importe from membresias where id = '00000000-0000-0000-0000-00000000cc03'), 0,
  'la membresía del cobro regalado queda en $0, sin deuda');
select throws_ok(
  $$insert into pagos (cliente_id, membresia_id, metodo, fecha, importe)
    values ('00000000-0000-0000-0000-00000000cc02', '00000000-0000-0000-0000-00000000cc04', 'Efectivo', current_date, 0)$$,
  '23514', null, 'un cobro NUEVO de $0 sigue sin poder registrarse');

-- Ingresos sueltos (dic 2026) ----------------------------------------------------
-- Alguien que viene a una sola clase: se anota en Finanzas sin darlo de alta.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select lives_ok(
  $$insert into ingresos (id, categoria, detalle, importe, fecha, metodo, registrado_por)
    values ('00000000-0000-0000-0000-00000000cd01', 'Clase suelta', 'Laura · Reformer 7:00', 45000,
            current_date, 'Efectivo', auth.uid())$$,
  'Administración anota un ingreso suelto');
select throws_ok(
  $$insert into ingresos (categoria, importe, fecha, metodo) values ('Otro', 10000, current_date + 1, 'Efectivo')$$,
  null, null, 'un ingreso no puede ser de mañana');
select throws_ok(
  $$insert into ingresos (categoria, importe, fecha, metodo) values ('Otro', 0, current_date, 'Efectivo')$$,
  '23514', null, 'un ingreso de $0 no entra');
select lives_ok(
  $$update ingresos set importe = 40000 where id = '00000000-0000-0000-0000-00000000cd01'$$,
  'Administración edita un ingreso');
reset role;
select is((select importe from ingresos where id = '00000000-0000-0000-0000-00000000cd01'), 40000,
  'el ingreso quedó con el importe editado');

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000cc01","role":"authenticated"}';
select is((select count(*)::int from ingresos), 0, 'Recepción no ve los ingresos sueltos');
reset role;

set local role anon;
select throws_ok($$select count(*) from ingresos$$, '42501', null, 'sin sesión no se leen los ingresos');
reset role;

-- Cuentas por cobrar (dic 2026) -------------------------------------------------
-- Gente que va a pagar y no ha pagado. Al cobrarla pasa a ser un ingreso suelto.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select lives_ok(
  $$insert into por_cobrar (id, nombre, detalle, importe, pagara_el, registrado_por)
    values ('00000000-0000-0000-0000-00000000ce01', 'Laura Pérez', 'Reformer martes', 45000,
            current_date + 3, auth.uid()),
           ('00000000-0000-0000-0000-00000000ce02', 'Marta Gil', null, 30000, null, auth.uid())$$,
  'Administración anota cuentas por cobrar');
select throws_ok(
  $$insert into por_cobrar (nombre, importe) values ('Sin importe', 0)$$,
  '23514', null, 'una cuenta por cobrar de $0 no entra');
select is(
  (select count(*)::int from ingresos where detalle like 'Laura Pérez%'), 0,
  'anotar una deuda NO crea ningún ingreso');
select lives_ok(
  $$select cobrar_cuenta('00000000-0000-0000-0000-00000000ce01', 'Nequi', current_date)$$,
  'Administración cobra una cuenta');
select results_eq(
  $$select i.importe, i.categoria::text, i.detalle, i.metodo::text
    from por_cobrar c join ingresos i on i.id = c.ingreso_id
    where c.id = '00000000-0000-0000-0000-00000000ce01' and c.cobrado_en = current_date$$,
  $$values (45000, 'Clase suelta', 'Laura Pérez · Reformer martes', 'Nequi')$$,
  'al cobrarla queda marcada y nace su ingreso suelto, con el nombre en el detalle');
select throws_ok(
  $$select cobrar_cuenta('00000000-0000-0000-0000-00000000ce01', 'Nequi', current_date)$$,
  'P0001', null, 'una cuenta no se cobra dos veces');
select throws_ok(
  $$select cobrar_cuenta('00000000-0000-0000-0000-00000000ce02', 'Efectivo', current_date + 1)$$,
  null, null, 'no se cobra con fecha de mañana');
delete from por_cobrar where id = '00000000-0000-0000-0000-00000000ce01';
reset role;
select is(
  (select count(*)::int from por_cobrar where id = '00000000-0000-0000-0000-00000000ce01'), 1,
  'una cuenta ya cobrada no se borra (tiene su ingreso)');

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000cc01","role":"authenticated"}';
select is((select count(*)::int from por_cobrar), 0, 'Recepción no ve las cuentas por cobrar');
select throws_ok(
  $$select cobrar_cuenta('00000000-0000-0000-0000-00000000ce02', 'Efectivo', current_date)$$,
  '42501', null, 'Recepción no cobra cuentas');
reset role;

-- Vino sin reservar (dic 2026) -------------------------------------------------
-- Quien vino sin reservar: se apunta a la clase ya empezada, sale «Asistió» y
-- se le descuenta del plan con el trigger de siempre.
set local request.jwt.claims to '{}';
insert into clientes (id, nombre, identificacion, acepta_terminos, correo) values
  ('00000000-0000-0000-0000-0000000000d7', 'Cliente sin reserva', 'TESTSINRES', true, 'sin-reserva@reforme.local');
insert into membresias (cliente_id, plan_id, inicio, vencimiento, importe, clases_reformer, clases_mat)
  values ('00000000-0000-0000-0000-0000000000d7', '00000000-0000-0000-0000-0000000000b1',
          '2019-06-01', '2019-06-30', 100000, 0, 2);
insert into clases (id, tipo, fecha, hora_inicio, duracion_min, instructora_id, cupos) values
  ('00000000-0000-0000-0000-00000000ab20', 'Mat', '2019-06-03', '09:00', 50, '00000000-0000-0000-0000-0000000000e1', 1),
  ('00000000-0000-0000-0000-00000000ab21', 'Mat', '2019-06-04', '09:00', 50, '00000000-0000-0000-0000-0000000000e1', 8),
  ('00000000-0000-0000-0000-00000000ab22', 'Mat', '2019-06-05', '09:00', 50, '00000000-0000-0000-0000-0000000000e1', 8),
  ('00000000-0000-0000-0000-00000000ab23', 'Mat', '2031-06-05', '09:00', 50, '00000000-0000-0000-0000-0000000000e1', 8);
-- La primera, llena: su único cupo es de otra persona.
insert into reservas (clase_id, cliente_id) values
  ('00000000-0000-0000-0000-00000000ab20', '00000000-0000-0000-0000-0000000000d1');

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select lives_ok(
  $$select vino_sin_reservar('00000000-0000-0000-0000-00000000ab20', '00000000-0000-0000-0000-0000000000d7')$$,
  'Administración descuenta la clase a quien vino sin reservar, aunque la clase estuviera llena');
select results_eq(
  $$select asistencia::text, membresia_id is not null from reservas
    where clase_id = '00000000-0000-0000-0000-00000000ab20' and cliente_id = '00000000-0000-0000-0000-0000000000d7'$$,
  $$values ('Asistió', true)$$,
  'queda «Asistió» y ligada a su membresía (se descuenta)');
select is(
  (select detalle from actividad_reservas
   where clase_id = '00000000-0000-0000-0000-00000000ab20' and cliente_id = '00000000-0000-0000-0000-0000000000d7'),
  'Vino sin reservar', 'en Actividad sale con el matiz «Vino sin reservar»');
select throws_ok(
  $$select vino_sin_reservar('00000000-0000-0000-0000-00000000ab20', '00000000-0000-0000-0000-0000000000d7')$$,
  'P0001', null, 'no se descuenta dos veces la misma clase');
select throws_ok(
  $$select vino_sin_reservar('00000000-0000-0000-0000-00000000ab23', '00000000-0000-0000-0000-0000000000d7')$$,
  'P0001', null, 'una clase que no ha empezado va por reserva normal');
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000cc01","role":"authenticated"}';
select lives_ok(
  $$select vino_sin_reservar('00000000-0000-0000-0000-00000000ab21', '00000000-0000-0000-0000-0000000000d7')$$,
  'Recepción también lo hace');
select throws_ok(
  $$select vino_sin_reservar('00000000-0000-0000-0000-00000000ab22', '00000000-0000-0000-0000-0000000000d7')$$,
  'P0001', null, 'sin clases en el plan no se descuenta');
reset role;
select is(
  (select count(*)::int from reservas where cliente_id = '00000000-0000-0000-0000-0000000000d7'), 2,
  'el saldo frena: dos clases de Mat, dos descuentos');

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}';
select throws_ok(
  $$select vino_sin_reservar('00000000-0000-0000-0000-00000000ab22', '00000000-0000-0000-0000-0000000000d1')$$,
  '42501', null, 'la instructora no descuenta clases');
reset role;

-- Planes en la portada (dic 2026) ------------------------------------------
-- El público ve los planes a la venta por `planes_publicos()`, no la tabla.
insert into planes (id, nombre, precio, vigencia_dias, modalidad, clases_mat, se_vende) values
  ('00000000-0000-0000-0000-00000000fa01', 'Test portada a la venta', 99000, 30, 'Mat', 4, true),
  ('00000000-0000-0000-0000-00000000fa02', 'Test portada retirado',   99000, 30, 'Mat', 4, false);

set local role anon;
select lives_ok($$select * from planes_publicos()$$, 'sin sesión se leen los planes a la venta');
select ok(
  exists (select 1 from planes_publicos() where id = '00000000-0000-0000-0000-00000000fa01'),
  'sale el plan que se vende');
select ok(
  not exists (select 1 from planes_publicos() where id = '00000000-0000-0000-0000-00000000fa02'),
  'el plan retirado no sale');
select throws_ok($$select count(*) from planes$$, '42501', null, 'la tabla planes sigue cerrada sin sesión');
reset role;

-- Renovar: hoy o al acabar (dic 2026) -------------------------------------------------
-- Quien gasta sus clases antes de tiempo y vuelve a comprar no espera al fin
-- del plan actual: el nuevo empieza hoy y las clases se suman.
insert into clientes (id, nombre, identificacion, correo) values
  ('00000000-0000-0000-0000-00000000d9a1', 'Cliente que renueva', 'TEST0R1', 'renueva-test@reforme.local');
insert into planes (id, nombre, precio, vigencia_dias, modalidad, clases_mat) values
  ('00000000-0000-0000-0000-00000000fb01', 'Test renovar Mat', 120000, 30, 'Mat', 4);
-- El plan actual: empezó hace 10 días, vence dentro de 20 y le queda 1 clase.
insert into membresias (id, cliente_id, plan_id, inicio, vencimiento, importe, clases_reformer, clases_mat)
  values ('00000000-0000-0000-0000-00000000fb11', '00000000-0000-0000-0000-00000000d9a1',
          '00000000-0000-0000-0000-00000000fb01', current_date - 10, current_date + 20, 120000, 0, 1);

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select is(
  (select count(*)::integer from clientes_pocas_clases(2)
   where cliente_id = '00000000-0000-0000-0000-00000000d9a1'),
  1, 'antes de renovar, con 1 clase, sale en «Pocas clases»');
select registrar_membresia('00000000-0000-0000-0000-00000000d9a1',
  '00000000-0000-0000-0000-00000000fb01', 'Efectivo');
select results_eq(
  $$select inicio, vencimiento from membresias
    where cliente_id = '00000000-0000-0000-0000-00000000d9a1'
      and id <> '00000000-0000-0000-0000-00000000fb11'$$,
  $$values (current_date, current_date + 30)$$,
  'renovar con un plan vigente empieza HOY, no al acabar el actual');
select is(
  (select sum(clases_mat - usadas_mat)::integer from saldo_clases('00000000-0000-0000-0000-00000000d9a1')
   where current_date between inicio and vencimiento),
  5, 'las clases se suman: 1 que le quedaba + 4 nuevas');
select is(
  (select count(*)::integer from clientes_pocas_clases(2)
   where cliente_id = '00000000-0000-0000-0000-00000000d9a1'),
  0, 'quien acaba de renovar ya no sale en «Pocas clases» (se suman sus planes)');
-- Si se elige «cuando acabe el actual», empieza el día después del último.
select registrar_membresia('00000000-0000-0000-0000-00000000d9a1',
  '00000000-0000-0000-0000-00000000fb01', 'Efectivo', true);
select is(
  (select max(inicio) from membresias where cliente_id = '00000000-0000-0000-0000-00000000d9a1'),
  current_date + 31,
  'con «al acabar el actual», empieza el día después del último vencimiento');
reset role;
select is(
  membresia_para('00000000-0000-0000-0000-00000000d9a1', current_date + 1, 'Mat'),
  '00000000-0000-0000-0000-00000000fb11'::uuid,
  'al reservar se gasta primero lo que le quedaba del plan anterior');

select * from finish();
rollback;
