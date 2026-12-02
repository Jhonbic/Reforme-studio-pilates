import { telefonoCO } from "./format";
import { descuentoVigente, precioVigente, type Descuento } from "./descuento";
import { aEstadoCampana, type CampanaConfig, type EstadoCampana, type TramoCampana } from "./campana";
import { conInstructoras, finDe, hoyEnBogota, sumarDias } from "./horario";
import { cache } from "react";
import type { DatosDashboard } from "./dashboard";
import type { DatosEstadisticas } from "./estadisticas";
import { crearClienteServidor } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/tipos";
import type { AltaCliente } from "./acciones";
import type { AvisoReserva } from "./actividad";

type FilaClienteVigente =
  Database["public"]["Views"]["clientes_vigentes"]["Row"];
import type {
  Clase,
  ClaseDelCliente,
  ClaseParaReservar,
  MembresiaConSaldo,
  ClaseEnAgenda,
  Configuracion,
  CuentaPorCobrar,
  HorasDelEstudio,
  Sala,
  SalaId,
  Cliente,
  EstadoClase,
  EstadoMembresia,
  MiembroEquipo,
  ModalidadPlan,
  Movimiento,
  PlanConMetricas,
  TipoPlan,
  UsuarioActual,
  PagoPendiente,
  DatosPersonales,
  PlanAdquirido,
} from "./types";

/**
 * Única puerta de entrada a los datos del panel.
 *
 * La UI llama SIEMPRE a estas funciones, nunca a `mock.ts` directamente. El día
 * que haya base de datos, se cambia el cuerpo de estas funciones (pasarán a ser
 * `async` y harán la consulta) y las pantallas no se tocan.
 */

/**
 * El libro de Finanzas: todos los cobros y todos los gastos, del más reciente
 * al más antiguo.
 *
 * ⚠️ **Sin filtro de periodo en la consulta, a propósito.** El periodo lo
 * cambia la pantalla al vuelo y compara con el periodo anterior: con un
 * estudio de este tamaño son unos cientos de filas al año, y traerlas una vez
 * hace que cambiar de mes sea instantáneo. Cuando pasen de unos miles, esta
 * función recibirá `[desde, hasta]` y el cambio de periodo irá al servidor.
 *
 * ⚠️ Los gastos solo los devuelve RLS a Administración. Por eso la página de
 * Finanzas es solo para ese rol: a Recepción le llegarían los cobros sin los
 * gastos, y la utilidad saldría inflada sin que nada lo advirtiera.
 */
/**
 * Las cuentas por cobrar PENDIENTES: primero las que tienen fecha de pago
 * (la más cercana arriba), luego las que no dijeron cuándo.
 * Solo Administración (RLS): a los demás les llegaría vacío.
 */
export async function getPorCobrar(): Promise<CuentaPorCobrar[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from("por_cobrar")
    .select("id, nombre, categoria, detalle, importe, anotado, pagara_el")
    .is("cobrado_en", null)
    .order("pagara_el", { ascending: true, nullsFirst: false })
    .order("anotado", { ascending: true });
  if (error) throw new Error(`No se pudieron leer las cuentas por cobrar: ${error.message}`);
  return data.map((c) => ({
    id: c.id,
    nombre: c.nombre,
    categoria: c.categoria,
    detalle: c.detalle,
    importe: c.importe,
    anotado: c.anotado,
    pagaraEl: c.pagara_el,
  }));
}

export async function getMovimientos(): Promise<Movimiento[]> {
  const supabase = await crearClienteServidor();
  const [pagos, gastos, ingresos] = await Promise.all([
    supabase
      .from("pagos")
      .select(
        "id, fecha, metodo, importe, cliente_id, importe_original, corregido_en, corregido_motivo, corregido_por, clientes(nombre), membresias(planes(nombre))",
      ),
    supabase
      .from("gastos")
      .select("id, fecha, metodo, importe, concepto, categoria, comprobante_path"),
    supabase.from("ingresos").select("id, fecha, metodo, importe, categoria, detalle"),
  ]);
  if (pagos.error) throw new Error(`No se pudieron leer los cobros: ${pagos.error.message}`);
  if (gastos.error) throw new Error(`No se pudieron leer los gastos: ${gastos.error.message}`);
  if (ingresos.error) throw new Error(`No se pudieron leer los ingresos: ${ingresos.error.message}`);

  // Quién corrigió cada cobro: por `equipo.cuenta_id` y no por `perfiles`,
  // que se borra al desactivar a alguien (la corrección se sigue leyendo).
  const cuentas = [...new Set(pagos.data.flatMap((p) => (p.corregido_por ? [p.corregido_por] : [])))];
  const nombres = new Map<string, string>();
  if (cuentas.length > 0) {
    const { data } = await supabase.from("equipo").select("cuenta_id, nombre").in("cuenta_id", cuentas);
    for (const e of data ?? []) if (e.cuenta_id) nombres.set(e.cuenta_id, e.nombre);
  }

  const movimientos: Movimiento[] = [
    ...pagos.data.map(
      (p): Movimiento => ({
        tipo: "cobro",
        id: p.id,
        fecha: p.fecha,
        metodo: p.metodo,
        importe: p.importe,
        clienteId: p.cliente_id,
        cliente: p.clientes?.nombre ?? "Cliente eliminado",
        plan: p.membresias?.planes?.nombre ?? null,
        correccion:
          p.importe_original !== null && p.corregido_en
            ? {
                importeOriginal: p.importe_original,
                motivo: p.corregido_motivo ?? "",
                en: p.corregido_en,
                por: p.corregido_por ? (nombres.get(p.corregido_por) ?? null) : null,
              }
            : null,
      }),
    ),
    ...gastos.data.map(
      (g): Movimiento => ({
        tipo: "gasto",
        id: g.id,
        fecha: g.fecha,
        metodo: g.metodo,
        importe: g.importe,
        concepto: g.concepto,
        categoria: g.categoria,
        comprobante: g.comprobante_path !== null,
      }),
    ),
    ...ingresos.data.map(
      (i): Movimiento => ({
        tipo: "ingreso",
        id: i.id,
        fecha: i.fecha,
        metodo: i.metodo,
        importe: i.importe,
        categoria: i.categoria,
        detalle: i.detalle,
      }),
    ),
  ];

  // Comparar cadenas ISO basta: se ordenan igual que cronológicamente.
  return movimientos.sort((a, b) => b.fecha.localeCompare(a.fecha));
}

/**
 * Una fila de la vista `clientes_vigentes` → el `Cliente` que pinta la UI.
 *
 * ⚠️ En una vista Postgres declara TODAS las columnas anulables, aunque en la
 * tabla no lo sean; de ahí los `??`. Los de verdad anulables son correo,
 * teléfono y última asistencia.
 *
 * ⚠️ Plan, vencimiento y estado vienen de la ÚLTIMA MEMBRESÍA. Hoy todos los
 * clientes tienen una, pero el alta de cliente no pregunta por el plan
 * (decisión del usuario), así que al conectar el alta (paso 6) aparecerán
 * clientes sin membresía, y `estado_de_membresia(null, …)` los da por
 * «Activa». Eso hay que resolverlo ahí, no aquí.
 */
function aCliente(f: FilaClienteVigente): Cliente {
  return {
    id: f.id ?? "",
    nombre: f.nombre ?? "",
    identificacion: f.identificacion ?? "",
    tipoIdentificacion: f.tipo_identificacion ?? undefined,
    correo: f.correo ?? "",
    // En la base va en crudo («3209078814»); el formato es cosa de la UI.
    telefono: f.telefono ? telefonoCO(f.telefono) : "",
    plan: (f.plan ?? "") as TipoPlan,
    estado: f.estado ?? "Sin plan",
    vencimiento: f.vencimiento ?? "",
    alta: f.alta ?? "",
    ultimaAsistencia: f.ultima_asistencia,
    importeRenovacion: f.importe_renovacion ?? 0,
    baja: f.baja,
  };
}

/**
 * La base de clientes, ordenada alfabéticamente. Es el orden por defecto de
 * `/admin/usuarios`; los demás criterios los aplica la propia pantalla.
 *
 * Lee de Supabase (vista `clientes_vigentes`), con la sesión de quien mira:
 * lo que devuelve lo decide RLS. Un error se LANZA en vez de devolver `[]`:
 * una lista vacía diría «no hay clientes», que es mentira.
 *
 * ⚠️ El orden lo hace JS con `localeCompare("es")` y no `order by`: la
 * colación de Postgres pondría «Álvaro» detrás de «Zoe».
 */
export async function getClientes(): Promise<Cliente[]> {
  const supabase = await crearClienteServidor();
  /* La vista solo trae el DÍA de alta; la hora exacta (`creado_en`) se pide
     aparte a `clientes` para ordenar quién se inscribió primero dentro del
     mismo día, sin tener que cambiar la vista en la base. */
  const [vista, horas] = await Promise.all([
    supabase.from("clientes_vigentes").select("*"),
    supabase.from("clientes").select("id, creado_en"),
  ]);
  if (vista.error) throw new Error(`No se pudieron leer los clientes: ${vista.error.message}`);
  // Sin la hora no se rompe nada: solo se pierde el desempate.
  const creadoEn = new Map((horas.data ?? []).map((h) => [h.id, h.creado_en]));

  return vista.data
    .map((f) => ({ ...aCliente(f), creadoEn: creadoEn.get(f.id ?? "") }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

/**
 * El equipo del estudio (tabla `equipo`), ordenado alfabéticamente. Desde oct
 * 2026 todo miembro tiene cuenta desde el alta; lo que se enciende y apaga es
 * el perfil entero (`activo`), no un «acceso al panel» aparte.
 */
export async function getEquipo(): Promise<MiembroEquipo[]> {
  const supabase = await crearClienteServidor();
  const equipo = await supabase.from("equipo").select("*");
  if (equipo.error) throw new Error(`No se pudo leer el equipo: ${equipo.error.message}`);

  return equipo.data
    .map((m) => ({
      id: m.id,
      nombre: m.nombre,
      correo: m.correo,
      // En la base va en crudo; el formato es cosa de la pantalla.
      telefono: m.telefono ? telefonoCO(m.telefono) : "",
      rol: m.rol,
      clasesSemana: m.clases_semana,
      activo: m.activo,
      alta: m.alta,
    }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

/**
 * Quién puede dar clase: instructoras **en activo**.
 *
 * ⚠️ El filtro por `activo` no es cosmético: es lo que impide programar una
 * clase con alguien que ya no trabaja en el estudio. Las clases pasadas de una
 * instructora dada de baja se siguen viendo —pasaron de verdad—, pero su nombre
 * desaparece del desplegable del formulario.
 */
/** Todo lo de Configuración: ajustes, salas y los días cerrados que vienen. */
export async function getConfiguracion(hoy: string): Promise<Configuracion> {
  const supabase = await crearClienteServidor();
  const [ajustes, salas, dias] = await Promise.all([
    supabase.from("ajustes").select("semanas_por_delante, horas_para_cancelar, meta_clientes").single(),
    getSalas(),
    supabase.from("dias_cerrados").select("fecha, motivo").gte("fecha", hoy).order("fecha"),
  ]);
  if (ajustes.error) throw new Error(`No se pudieron leer los ajustes: ${ajustes.error.message}`);
  if (dias.error) throw new Error(`No se pudieron leer los días cerrados: ${dias.error.message}`);

  // Clases que siguen en días cerrados: las que tenían reservas. (Sin relación
  // entre las dos tablas, no se puede embeber: se piden por fecha.)
  const porDia = new Map<string, number>();
  if (dias.data.length > 0) {
    const { data: quedan, error } = await supabase
      .from("clases")
      .select("fecha")
      .eq("cancelada", false)
      .in("fecha", dias.data.map((d) => d.fecha));
    if (error) throw new Error(`No se pudieron leer las clases de los días cerrados: ${error.message}`);
    for (const c of quedan) porDia.set(c.fecha, (porDia.get(c.fecha) ?? 0) + 1);
  }
  return {
    semanasPorDelante: ajustes.data.semanas_por_delante,
    metaClientes: ajustes.data.meta_clientes,
    horasParaCancelar: ajustes.data.horas_para_cancelar,
    salas,
    diasCerrados: dias.data.map((d) => ({ fecha: d.fecha, motivo: d.motivo, conReservas: porDia.get(d.fecha) ?? 0 })),
  };
}

/** La meta de clientes activos del estudio (tabla `ajustes`). */
export async function getMetaClientes(): Promise<number> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from("ajustes").select("meta_clientes").single();
  if (error) throw new Error(`No se pudo leer la meta: ${error.message}`);
  return data.meta_clientes;
}

/**
 * Membresías que no están pagadas enteras, de la que vence antes a la que
 * vence después. Solo el mostrador las ve (la vista lo filtra): a los demás
 * les llega vacía, no todo como deuda.
 */
export async function getPagosPendientes(clienteId?: string): Promise<PagoPendiente[]> {
  const supabase = await crearClienteServidor();
  let consulta = supabase
    .from("membresias_pendientes")
    .select("membresia_id, cliente_id, nombre, telefono, plan, inicio, vencimiento, importe, pagado, pendiente")
    .order("vencimiento");
  if (clienteId) consulta = consulta.eq("cliente_id", clienteId);
  const { data, error } = await consulta;
  if (error) throw new Error(`No se pudieron leer los pagos pendientes: ${error.message}`);
  return data.map((p) => ({
    membresiaId: p.membresia_id ?? "",
    clienteId: p.cliente_id ?? "",
    nombre: p.nombre ?? "",
    telefono: p.telefono,
    plan: p.plan ?? "",
    inicio: p.inicio ?? "",
    vencimiento: p.vencimiento ?? "",
    importe: p.importe ?? 0,
    pagado: p.pagado ?? 0,
    pendiente: p.pendiente ?? 0,
  }));
}

/**
 * Los cobros desde una fecha, más los ingresos sueltos (dic 2026): para los
 * ingresos del mes del dashboard. Tienen que sumar lo mismo que Finanzas.
 */
export async function getPagosDesde(desde: string): Promise<{ fecha: string; importe: number }[]> {
  const supabase = await crearClienteServidor();
  const [pagos, ingresos] = await Promise.all([
    supabase.from("pagos").select("fecha, importe").gte("fecha", desde),
    supabase.from("ingresos").select("fecha, importe").gte("fecha", desde),
  ]);
  if (pagos.error) throw new Error(`No se pudieron leer los pagos: ${pagos.error.message}`);
  // Sin la migración de ingresos sueltos, el dashboard sigue con los cobros.
  if (ingresos.error) console.error("No se pudieron leer los ingresos sueltos:", ingresos.error.message);
  return [...pagos.data, ...(ingresos.data ?? [])];
}

/** Cuántas semanas por delante mantiene la agenda (tabla `ajustes`). */
export async function getSemanasAgenda(): Promise<number> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from("ajustes").select("semanas_por_delante").single();
  if (error) throw new Error(`No se pudieron leer los ajustes: ${error.message}`);
  return data.semanas_por_delante;
}

/**
 * Rellena la agenda con el horario hasta las semanas que toca (solo los días
 * nuevos; la base lo decide). La llama la agenda antes de leer. Hay además un
 * cron diario: esto es la red por si el cron fallara.
 *
 * ⚠️ No rompe la página si falla: la agenda se pinta igual con lo que haya.
 */
export async function extenderAgenda(): Promise<void> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc("extender_agenda");
  if (error) console.error(`No se pudo rellenar la agenda: ${error.message}`);
}

/**
 * Las horas a las que abre el estudio cada día de la semana, desde las franjas
 * de `horario_semanal` (encendidas o no). La agenda pinta un hueco
 * «+ Programar aquí» en cada una, así que un día vacío ya enseña dónde se
 * puede poner una clase sin tener que ir a otra pantalla.
 */
export async function getHorasDelEstudio(): Promise<HorasDelEstudio> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from("horario_semanal").select("dia, hora_inicio");
  if (error) throw new Error(`No se pudieron leer las horas del estudio: ${error.message}`);
  const horas: HorasDelEstudio = {};
  for (const f of data) (horas[f.dia] ??= []).push(f.hora_inicio.slice(0, 5));
  for (const dia of Object.keys(horas)) horas[Number(dia)] = [...new Set(horas[Number(dia)])].sort();
  return horas;
}

/** Las salas y su aforo (tabla `salas`): el formulario de clase no deja pasar de ahí. */
export async function getSalas(): Promise<Sala[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from("salas").select("id, nombre, capacidad").order("id", { ascending: false });
  if (error) throw new Error(`No se pudieron leer las salas: ${error.message}`);
  return data.map((s) => ({ id: s.id as SalaId, nombre: s.nombre, capacidad: s.capacidad }));
}

export async function getInstructoras(): Promise<MiembroEquipo[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from("equipo")
    .select("*")
    .eq("rol", "Instructora")
    .eq("activo", true)
    .order("nombre");
  if (error) throw new Error(`No se pudieron leer las instructoras: ${error.message}`);
  return data.map((m) => ({
    id: m.id,
    nombre: m.nombre,
    correo: m.correo,
    telefono: m.telefono ? telefonoCO(m.telefono) : "",
    rol: m.rol,
    clasesSemana: m.clases_semana,
    activo: m.activo,
    alta: m.alta,
  }));
}

/**
 * En qué punto está una clase.
 *
 * ⚠️ **El orden de las comprobaciones ES la definición del estado**, igual que
 * el `CASE` de `estado_de_membresia()` en la base de datos:
 * - `Cancelada` va primero y gana incluso a una fecha pasada: para quien la
 *   tenía reservada, lo que cuenta es que se anuló.
 * - `Finalizada` gana a `Llena`: una clase de ayer no admite reservas porque
 *   terminó, no porque esté completa.
 *
 * Desde que la agenda lee la base (oct 2026), «Finalizada» se decide por la
 * HORA de Bogotá y no solo por la fecha: la clase de las 07:00 ya ha terminado
 * a las 10:00 del mismo día. Antes no se podía: `getHoy()` era una fecha
 * congelada y el panel se prerenderizaba. Se calcula en el servidor y baja ya
 * resuelto, así que servidor y navegador no pueden discrepar.
 */
function estadoDeClase(
  c: Clase,
  horaFin: string,
  hoy: string,
  ahora: string,
): EstadoClase {
  if (c.cancelada) return "Cancelada";
  if (c.fecha < hoy || (c.fecha === hoy && horaFin <= ahora)) return "Finalizada";
  if (c.reservas >= c.cupos) return "Llena";
  return "Programada";
}

/** Misma frontera que `marcar_asistencia` en la base: desde la hora de inicio. */
function yaEmpezo(fecha: string, horaInicio: string, hoy: string, ahora: string) {
  return fecha < hoy || (fecha === hoy && horaInicio <= ahora);
}

/**
 * Ventana de la agenda que viaja al navegador: 5 semanas atrás y 13 por
 * delante. Cambiar de día dentro de ella es instantáneo; fuera de ella la tira
 * enseña días vacíos. Con un horario que se repite, cientos de clases; cuando
 * sean miles, la página pedirá la semana que se mira.
 */
const AGENDA_DIAS_ATRAS = 35;
const AGENDA_DIAS_ADELANTE = 91;

/**
 * La agenda, ya resuelta: cada clase con el nombre de su instructora, su hora
 * de fin, su estado, los cupos libres y quién la reservó.
 *
 * ⚠️ **Todo eso se calcula aquí y no en la pantalla.** Si el estado se dedujera
 * en cada componente, la misma clase podría salir «Llena» en la fila y
 * «Programada» en el resumen del día.
 *
 * `reservas` ya no es un número escrito: es cuántas filas tiene en la tabla
 * `reservas`.
 */
export async function getClases(hoy: string, ahora: string): Promise<ClaseEnAgenda[]> {
  const supabase = await crearClienteServidor();
  const desde = sumarDias(hoy, -AGENDA_DIAS_ATRAS);
  const hasta = sumarDias(hoy, AGENDA_DIAS_ADELANTE);
  const { data, error } = await supabase
    .from("clases")
    .select(
      // ⚠️ `clases` tiene DOS claves a `equipo` (primera y segunda
      // instructora): sin el nombre de la clave, PostgREST no sabe cuál
      // embeber y falla con «more than one relationship».
      "id, tipo, sala, fecha, hora_inicio, duracion_min, instructora_id, instructora2_id, cupos, cancelada, franja_id, serie:horario_semanal(hasta), equipo!clases_instructora_id_fkey(nombre), segunda:equipo!clases_instructora2_id_fkey(nombre), reservas(id, cliente_id, asistencia, clientes(nombre)), lista_espera(id, cliente_id, creado_en, clientes(nombre))",
    )
    .gte("fecha", desde)
    .lte("fecha", hasta)
    .order("fecha")
    .order("hora_inicio");
  if (error) throw new Error(`No se pudo leer la agenda: ${error.message}`);

  /* ⚠️ Una instructora no lee `clientes` (RLS, migración 20261115120000): el
     embebido le llega vacío. Los nombres de quien va a SUS clases los da
     `nombres_en_mis_clases`; los de las clases de otras no los ve. Solo se
     pide si hace falta: al mostrador nunca le falta ninguno. */
  const faltan = data.some(
    (f) => f.reservas.some((r) => !r.clientes) || f.lista_espera.some((e) => !e.clientes),
  );
  const nombres = new Map<string, string>();
  if (faltan) {
    const r = await supabase.rpc("nombres_en_mis_clases", { p_desde: desde, p_hasta: hasta });
    if (r.error) console.error(`No se pudieron leer los nombres de tus clases: ${r.error.message}`);
    // ⚠️ Por clase Y cliente: una alumna suya que también va a la clase de
    // otra instructora no tiene que salir con nombre en esa otra clase.
    for (const n of r.data ?? []) nombres.set(`${n.clase_id}|${n.cliente_id}`, n.nombre);
  }

  return data.map((f) => {
    const nombreDe = (clienteId: string, embebido: { nombre: string } | null) =>
      embebido?.nombre ?? nombres.get(`${f.id}|${clienteId}`) ?? null;
    const ocultos =
      f.reservas.some((r) => nombreDe(r.cliente_id, r.clientes) === null) ||
      f.lista_espera.some((e) => nombreDe(e.cliente_id, e.clientes) === null);
    const reservados = f.reservas
      .map((r) => ({
        id: r.id,
        clienteId: r.cliente_id,
        nombre: nombreDe(r.cliente_id, r.clientes) ?? "",
        asistencia: r.asistencia,
      }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
    const enEspera = [...f.lista_espera]
      .sort((a, b) => a.creado_en.localeCompare(b.creado_en))
      .map((e) => ({ id: e.id, clienteId: e.cliente_id, nombre: nombreDe(e.cliente_id, e.clientes) ?? "" }));
    const clase: Clase = {
      id: f.id,
      tipo: f.tipo,
      sala: f.sala as SalaId,
      fecha: f.fecha,
      // Postgres devuelve `time` como «07:00:00»; la agenda trabaja en «07:00»
      // (se ordena igual alfabética que cronológicamente).
      horaInicio: f.hora_inicio.slice(0, 5),
      duracionMin: f.duracion_min,
      instructoraId: f.instructora_id,
      instructora2Id: f.instructora2_id,
      cupos: f.cupos,
      reservas: reservados.length,
      cancelada: f.cancelada,
    };
    const horaFin = finDe(clase.horaInicio, clase.duracionMin);
    return {
      ...clase,
      franjaId: f.franja_id,
      serieHasta: f.serie?.hasta ?? null,
      /* Una instructora borrada del equipo no puede pasar (`restrict`), pero si
         faltara el dato se nota en vez de disimularlo. */
      instructora: f.equipo?.nombre ?? "Sin asignar",
      instructora2: f.segunda?.nombre ?? null,
      horaFin,
      estado: estadoDeClase(clase, horaFin, hoy, ahora),
      /* Nunca negativo: la base no deja que haya más reservas que cupos, pero
         «−2 libres» sería ruido si algún día pasara. */
      libres: Math.max(0, clase.cupos - clase.reservas),
      empezada: yaEmpezo(clase.fecha, clase.horaInicio, hoy, ahora),
      reservados,
      enEspera,
      ...(ocultos && { nombresOcultos: true }),
    };
  });
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Un cliente por su id, o `undefined` si no existe (→ 404 en la ficha).
 *
 * ⚠️ El id se valida ANTES de preguntar: la columna es `uuid`, y con
 * `/admin/usuarios/loquesea` Postgres no respondería «no existe», sino un
 * error de sintaxis, que acabaría en un 500 en vez de en el 404 que es.
 *
 * `cache()` porque la ficha la pide dos veces —`generateMetadata` y la
 * página— y así es una sola consulta.
 */
export const getCliente = cache(
  async (id: string): Promise<Cliente | undefined> => {
    if (!UUID.test(id)) return undefined;

    const supabase = await crearClienteServidor();
    const { data, error } = await supabase
      .from("clientes_vigentes")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(`No se pudo leer el cliente: ${error.message}`);

    return data ? aCliente(data) : undefined;
  },
);

/**
 * Todos los datos de la ficha de un cliente, tal como los pide el formulario
 * (para editarlos). La vista no los trae: EPS, emergencia y acudiente viven
 * solo en `clientes`. Teléfonos en dígitos crudos, como se guardan.
 */
export async function getDatosCliente(id: string): Promise<AltaCliente | undefined> {
  if (!UUID.test(id)) return undefined;
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from("clientes").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(`No se pudo leer el cliente: ${error.message}`);
  if (!data) return undefined;
  return {
    nombre: data.nombre,
    tipoIdentificacion: data.tipo_identificacion,
    identificacion: data.identificacion,
    fechaNacimiento: data.fecha_nacimiento ?? "",
    telefono: data.telefono ?? "",
    correo: data.correo ?? "",
    eps: data.eps ?? "",
    emergenciaNombre: data.emergencia_nombre ?? "",
    emergenciaTelefono: data.emergencia_telefono ?? "",
    acudiente: data.acudiente_nombre
      ? {
          nombre: data.acudiente_nombre,
          identificacion: data.acudiente_identificacion ?? "",
          telefono: data.acudiente_telefono ?? "",
        }
      : undefined,
    aceptaTerminos: data.acepta_terminos,
  };
}

/**
 * Los datos personales de un cliente para su ficha (nacimiento, dirección,
 * EPS, emergencia, acudiente, términos). Aparte de `getCliente` porque la
 * vista `clientes_vigentes` del listado no los lleva, y el listado no los
 * necesita.
 */
export async function getDatosPersonales(id: string): Promise<DatosPersonales | null> {
  if (!UUID.test(id)) return null;
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from("clientes")
    .select(
      "fecha_nacimiento, direccion, eps, emergencia_nombre, emergencia_telefono, acudiente_nombre, acudiente_identificacion, acudiente_telefono, acepta_terminos",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`No se pudieron leer sus datos: ${error.message}`);
  if (!data) return null;
  const tel = (t: string | null) => (t ? telefonoCO(t) : null);
  return {
    fechaNacimiento: data.fecha_nacimiento,
    direccion: data.direccion,
    eps: data.eps,
    emergencia: { nombre: data.emergencia_nombre, telefono: tel(data.emergencia_telefono) },
    acudiente: data.acudiente_nombre
      ? {
          nombre: data.acudiente_nombre,
          identificacion: data.acudiente_identificacion,
          telefono: tel(data.acudiente_telefono),
        }
      : null,
    aceptaTerminos: data.acepta_terminos,
  };
}

/**
 * Los planes que ha comprado un cliente, del más reciente al más antiguo, con
 * lo que pagó de cada uno.
 *
 * ⚠️ Los pagos solo se piden con `conPagos` (el mostrador): RLS no se los da a
 * las instructoras y la consulta devolvería vacío, no error — saldría «pagó
 * $0» de todo. Sin ellos, `pagado` va `null` y la ficha no lo pinta.
 */
export async function getPlanesAdquiridos(clienteId: string, conPagos: boolean): Promise<PlanAdquirido[]> {
  if (!UUID.test(clienteId)) return [];
  const supabase = await crearClienteServidor();
  const [membresias, pagos] = await Promise.all([
    supabase
      .from("membresias")
      .select("id, plan_id, inicio, vencimiento, importe, clases_reformer, clases_mat, planes(nombre, modalidad)")
      .eq("cliente_id", clienteId)
      .order("inicio", { ascending: false }),
    conPagos
      ? supabase.from("pagos").select("membresia_id, importe").eq("cliente_id", clienteId)
      : Promise.resolve(null),
  ]);
  if (membresias.error) throw new Error(`No se pudieron leer sus planes: ${membresias.error.message}`);
  if (pagos?.error) throw new Error(`No se pudieron leer sus pagos: ${pagos.error.message}`);

  const pagadoPor = new Map<string, number>();
  for (const p of pagos?.data ?? []) {
    if (p.membresia_id) pagadoPor.set(p.membresia_id, (pagadoPor.get(p.membresia_id) ?? 0) + p.importe);
  }
  return membresias.data.map((m) => ({
    id: m.id,
    planId: m.plan_id,
    plan: m.planes?.nombre ?? "Plan",
    modalidad: m.planes?.modalidad ?? "Mat",
    inicio: m.inicio,
    vencimiento: m.vencimiento,
    importe: m.importe,
    clasesReformer: m.clases_reformer,
    clasesMat: m.clases_mat,
    pagado: conPagos ? (pagadoPor.get(m.id) ?? 0) : null,
  }));
}

/** Motivo de la baja de un cliente, o `null`. Solo lo enseña la ficha. */
export async function getMotivoBaja(id: string): Promise<string | null> {
  if (!UUID.test(id)) return null;
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from("clientes").select("baja_motivo").eq("id", id).maybeSingle();
  return data?.baja_motivo ?? null;
}

/**
 * El catálogo de planes (tabla `planes`) con lo que ha pasado con cada uno,
 * del más barato al más caro.
 *
 * - **Clientes**: se cuentan sobre `clientes_vigentes`, la misma vista del
 *   listado de Usuarios, así que las dos pantallas no pueden discrepar.
 *   ⚠️ Esa vista da el plan por NOMBRE, no por id. Hoy da igual (`nombre` es
 *   `unique`), pero si un día se renombra un plan, se cuenta bien igualmente
 *   porque la vista lee el nombre actual del plan.
 * - **Cobrado en 30 días**: suma de `pagos` cuya membresía es de este plan.
 *   Ventana móvil y no «este mes»: el día 1 de cada mes saldría todo a cero.
 *
 * `puedeVerCobros` lo decide quien llama según el rol: RLS no le da los pagos
 * a las instructoras, y la consulta no fallaría, devolvería cero filas.
 */
export async function getPlanes(
  hoy: string,
  puedeVerCobros: boolean,
): Promise<PlanConMetricas[]> {
  const supabase = await crearClienteServidor();
  const desde = sumarDias(hoy, -29);

  const [planes, vigentes, pagos] = await Promise.all([
    supabase.from("planes").select("*").order("precio"),
    supabase.from("clientes_vigentes").select("plan, estado"),
    puedeVerCobros
      ? supabase
          .from("pagos")
          .select("importe, membresias(plan_id)")
          .gte("fecha", desde)
          .lte("fecha", hoy)
      : Promise.resolve(null),
  ]);
  if (planes.error) throw new Error(`No se pudieron leer los planes: ${planes.error.message}`);
  if (vigentes.error) throw new Error(`No se pudieron contar los clientes: ${vigentes.error.message}`);
  if (pagos?.error) throw new Error(`No se pudieron leer los cobros: ${pagos.error.message}`);

  const clientes = new Map<string, number>();
  for (const v of vigentes.data) {
    if (!v.plan || v.estado === "Vencida" || v.estado === "De baja") continue;
    clientes.set(v.plan, (clientes.get(v.plan) ?? 0) + 1);
  }

  const cobrado = new Map<string, number>();
  for (const p of pagos?.data ?? []) {
    const planId = p.membresias?.plan_id;
    if (!planId) continue;
    cobrado.set(planId, (cobrado.get(planId) ?? 0) + p.importe);
  }

  return planes.data.map((p) => ({
    id: p.id,
    nombreVisible: p.nombre,
    precio: p.precio,
    vigenciaDias: p.vigencia_dias,
    modalidad: p.modalidad,
    clasesReformer: p.clases_reformer,
    clasesMat: p.clases_mat,
    clasesIncluidas: p.clases_reformer + p.clases_mat,
    seVende: p.se_vende,
    descripcion: p.descripcion,
    caracteristicas: p.caracteristicas,
    clientes: clientes.get(p.nombre) ?? 0,
    cobrado30d: puedeVerCobros ? (cobrado.get(p.id) ?? 0) : null,
    descuentoPct: p.descuento_pct,
    descuentoHasta: p.descuento_hasta,
    destacado: p.destacado,
  }));
}

/** Si el cliente puede entrar a la web (`/mi-cuenta`): tiene cuenta enlazada. */
export async function tieneAccesoWeb(clienteId: string): Promise<boolean> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("clientes")
    .select("cuenta_id")
    .eq("id", clienteId)
    .maybeSingle();
  return Boolean(data?.cuenta_id);
}

/** Un plan que se puede contratar hoy, con lo justo para elegirlo y calcular
 *  hasta cuándo dura. */
export type PlanALaVenta = {
  id: string;
  nombre: string;
  /** Lo que se cobra HOY: con el descuento, si hay uno vigente. */
  precio: number;
  /** El precio de siempre, sin descuento (el «antes» de la tarjeta). */
  precioLista: number;
  /** El descuento vigente hoy, o `null`. */
  descuento: Descuento | null;
  vigenciaDias: number;
  modalidad: ModalidadPlan;
  clasesReformer: number;
  clasesMat: number;
  /** El plan destacado (cinta en la vista del cliente). */
  destacado: boolean;
  /** Lo que incluye, además de clases y vigencia (lo escribe Administración). */
  caracteristicas: string[];
};

/**
 * Los planes que se venden, del más barato al más caro: las opciones del
 * diálogo «Asignar plan». Los retirados (`se_vende = false`) no salen, y la
 * función de la base tampoco los aceptaría.
 */
export async function getPlanesALaVenta(): Promise<PlanALaVenta[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from("planes")
    .select(
      "id, nombre, precio, vigencia_dias, modalidad, clases_reformer, clases_mat, descuento_pct, descuento_hasta, destacado, caracteristicas",
    )
    .eq("se_vende", true)
    .order("precio");
  if (error) throw new Error(`No se pudieron leer los planes: ${error.message}`);
  // «Hoy» de Bogotá: el mismo día con el que la base decide si el descuento
  // sigue vigente al cobrar (`precio_vigente`).
  const hoy = hoyEnBogota();
  return data.map((p) => ({
    id: p.id,
    nombre: p.nombre,
    precio: precioVigente(p.precio, p.descuento_pct, p.descuento_hasta, hoy),
    precioLista: p.precio,
    descuento: descuentoVigente(p.descuento_pct, p.descuento_hasta, hoy),
    vigenciaDias: p.vigencia_dias,
    modalidad: p.modalidad,
    clasesReformer: p.clases_reformer,
    clasesMat: p.clases_mat,
    destacado: p.destacado,
    caracteristicas: p.caracteristicas,
  }));
}

/**
 * La campaña de descuento por tramos que corre hoy (Bogotá), o `null`.
 * Solo cifras: la misma función la pide la web pública.
 *
 * ⚠️ **No lanza**: si la base falla (o aún no tiene la migración, en los
 * minutos de un despliegue), se registra y se sigue como si no hubiera
 * campaña. Una promoción no puede tumbar el dashboard ni la ficha del
 * cliente. Lo que se cobra lo decide igual la base, con o sin este dato.
 */
export async function getEstadoCampana(): Promise<EstadoCampana | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc("estado_campana", { p_fecha: hoyEnBogota() });
  if (error) {
    console.error(`No se pudo leer la campaña: ${error.message}`);
    return null;
  }
  const c = data?.[0];
  return c ? aEstadoCampana(c) : null;
}

/**
 * La campaña en curso para el dashboard: su estado y los tramos (para la
 * barra por tramos), o `null` si hoy no corre ninguna. Todo el equipo la ve:
 * son cifras, y Recepción es quien vende.
 */
export async function getCampanaEnCurso(): Promise<(EstadoCampana & { tramos: TramoCampana[] }) | null> {
  const estado = await getEstadoCampana();
  if (!estado) return null;
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from("campana_tramos")
    .select("cupos, descuento_pct")
    .eq("campana_id", estado.id)
    .order("orden");
  // Como `getEstadoCampana`: sin tramos no se pinta la tarjeta, pero el
  // dashboard sigue.
  if (error) {
    console.error(`No se pudieron leer los tramos: ${error.message}`);
    return null;
  }
  return { ...estado, tramos: data.map((t) => ({ cupos: t.cupos, pct: t.descuento_pct })) };
}

/**
 * Las campañas para Configuración: las que siguen y las últimas terminadas,
 * de la más reciente a la más antigua, con sus tramos y cuántas se vendieron.
 * Solo Administración (RLS: el personal las lee, pero solo ella las gestiona).
 */
export async function getCampanas(): Promise<CampanaConfig[]> {
  const supabase = await crearClienteServidor();
  const [{ data, error }, ventas] = await Promise.all([
    supabase
      .from("campanas")
      .select(
        "id, nombre, desde, hasta, inicio_membresias, cerrada, campana_tramos(orden, cupos, descuento_pct), campana_planes_excluidos(plan_id)",
      )
      .order("desde", { ascending: false })
      .limit(6),
    // Pocas filas (como mucho la meta de cada campaña): se cuentan aquí.
    supabase.from("membresias").select("campana_id").not("campana_id", "is", null),
  ]);
  if (error) throw new Error(`No se pudieron leer las campañas: ${error.message}`);
  if (ventas.error) throw new Error(`No se pudieron contar las ventas: ${ventas.error.message}`);
  const vendidas = new Map<string, number>();
  for (const v of ventas.data) if (v.campana_id) vendidas.set(v.campana_id, (vendidas.get(v.campana_id) ?? 0) + 1);
  return data.map((c) => ({
    id: c.id,
    nombre: c.nombre,
    desde: c.desde,
    hasta: c.hasta,
    inicioMembresias: c.inicio_membresias,
    cerrada: c.cerrada,
    tramos: [...c.campana_tramos]
      .sort((a, b) => a.orden - b.orden)
      .map((t) => ({ cupos: t.cupos, pct: t.descuento_pct })),
    vendidas: vendidas.get(c.id) ?? 0,
    planesExcluidos: c.campana_planes_excluidos.map((e) => e.plan_id),
  }));
}

/**
 * Cuántos clientes hay en cada estado, más el total: los números de las
 * pastillas de filtro de `/admin/usuarios`.
 *
 * ⚠️ Mientras el dashboard siga en `mock.ts` (paso 5), sus cifras y estas NO
 * coinciden: aquí son los clientes de Supabase.
 */
export function getConteoEstados(
  clientes: Cliente[],
): Record<EstadoMembresia | "Todas", number> {
  const conteo: Record<EstadoMembresia | "Todas", number> = {
    // «Todas» son las que siguen en el estudio: las de baja tienen su pastilla.
    Todas: clientes.filter((c) => c.estado !== "De baja").length,
    Activa: 0,
    "Por vencer": 0,
    Vencida: 0,
    Inactiva: 0,
    "Sin plan": 0,
    "De baja": 0,
  };
  // Se cuenta sobre la lista que ya se pidió, no con otra consulta: así las
  // pastillas y las filas no pueden decir cosas distintas.
  for (const c of clientes) conteo[c.estado] += 1;
  return conteo;
}

/**
 * Quién está usando el panel: la sesión de Supabase más su fila de `perfiles`.
 *
 * Devuelve `null` en los dos casos en que no se debe entrar, y el layout echa a
 * `/login`:
 * - **sin sesión** (el proxy ya lo filtra, pero el layout no se fía de él);
 * - **con sesión pero sin perfil**: estar en `auth.users` no hace a nadie del
 *   estudio. Es la misma regla que aplica RLS con `tiene_perfil()`, y aquí se
 *   repite para no pintar un panel vacío a quien la base no le va a dar nada.
 *
 * ⚠️ `getUser()` y no `getSession()`: getUser pregunta al servidor de Auth,
 * así que una cookie falsificada o de una cuenta borrada no pasa.
 *
 * `cache()` hace que, si dos componentes la llaman en el mismo render, la
 * consulta se haga una sola vez.
 */
export const getUsuarioActual = cache(
  async (): Promise<UsuarioActual | null> => {
    const supabase = await crearClienteServidor();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const { data: perfil } = await supabase
      .from("perfiles")
      .select("nombre, rol")
      .eq("id", user.id)
      .maybeSingle();
    if (!perfil) return null;

    return { nombre: perfil.nombre, correo: user.email ?? "", rol: perfil.rol };
  },
);

/**
 * Lo que la pestaña Clientes del Dashboard necesita de la base, en una ida.
 * Lo calcula `lib/admin/dashboard.ts` (funciones puras).
 *
 * Sin pagos ni gastos: desde oct 2026 el dinero vive en Finanzas. Todo lo que
 * se pide aquí lo puede leer cualquier persona del equipo (RLS:
 * `tiene_perfil()`), así que el dashboard es el mismo para los tres roles.
 *
 * La fecha de nacimiento no está en la vista `clientes_vigentes`, así que se
 * pide a `clientes` y se une por id.
 */
export async function getDatosDashboard(): Promise<DatosDashboard> {
  const supabase = await crearClienteServidor();
  const [vigentes, nacimientos, membresias] = await Promise.all([
    supabase
      .from("clientes_vigentes")
      .select("id, nombre, telefono, plan, estado, vencimiento"),
    supabase.from("clientes").select("id, fecha_nacimiento"),
    supabase.from("membresias").select("cliente_id, inicio, vencimiento"),
  ]);
  for (const r of [vigentes, nacimientos, membresias]) {
    if (r.error) throw new Error(`No se pudo leer el dashboard: ${r.error.message}`);
  }

  const nacio = new Map(
    (nacimientos.data ?? []).map((c) => [c.id, c.fecha_nacimiento]),
  );
  return {
    clientes: (vigentes.data ?? []).map((v) => ({
      id: v.id ?? "",
      nombre: v.nombre ?? "",
      telefono: v.telefono,
      plan: v.plan,
      estado: v.estado,
      vencimiento: v.vencimiento,
      nacimiento: nacio.get(v.id ?? "") ?? null,
    })),
    membresias: (membresias.data ?? []).map((m) => ({
      clienteId: m.cliente_id,
      inicio: m.inicio,
      vencimiento: m.vencimiento,
    })),
  };
}

/**
 * Lo que necesita `/admin/estadisticas`, en una ida. Los cálculos los hace
 * `lib/admin/estadisticas.ts` (funciones puras).
 *
 * ⚠️ Solo para Administración: incluye los pagos (para «cuánto deja cada
 * cliente»), y RLS no se los da a las instructoras. La página lo comprueba
 * antes de llamar.
 */
export async function getDatosEstadisticas(): Promise<DatosEstadisticas> {
  const supabase = await crearClienteServidor();
  const [clientes, membresias, pagos, planes] = await Promise.all([
    supabase.from("clientes").select("id, nombre, fecha_nacimiento"),
    supabase.from("membresias").select("cliente_id, plan_id, inicio, vencimiento"),
    supabase.from("pagos").select("cliente_id, importe"),
    supabase.from("planes").select("id, nombre, clases_reformer, clases_mat, vigencia_dias"),
  ]);
  for (const r of [clientes, membresias, pagos, planes]) {
    if (r.error) throw new Error(`No se pudieron leer las estadísticas: ${r.error.message}`);
  }
  return {
    clientes: (clientes.data ?? []).map((c) => ({
      id: c.id,
      nombre: c.nombre,
      nacimiento: c.fecha_nacimiento,
    })),
    membresias: (membresias.data ?? []).map((m) => ({
      clienteId: m.cliente_id,
      planId: m.plan_id,
      inicio: m.inicio,
      vencimiento: m.vencimiento,
    })),
    pagos: (pagos.data ?? []).map((p) => ({ clienteId: p.cliente_id, importe: p.importe })),
    planes: (planes.data ?? []).map((p) => ({
      id: p.id,
      nombre: p.nombre,
      clasesIncluidas: p.clases_reformer + p.clases_mat,
      vigenciaDias: p.vigencia_dias,
    })),
  };
}

/** Un cliente con plan vigente al que le quedan pocas clases por reservar. */
export type ClientePocasClases = {
  id: string;
  nombre: string;
  telefono: string | null;
  plan: string;
  vencimiento: string;
  /** Reformer + Mat. */
  quedan: number;
};

/**
 * A quién le quedan entre 1 y `max` clases de su plan (pedido del estudio,
 * oct 2026): la lista «Pocas clases» del dashboard, para avisarle por
 * WhatsApp antes de que se le acaben. Lo calcula la base
 * (`clientes_pocas_clases`), con la misma cuenta que el saldo de la ficha.
 * Quien ya renovó (tiene otra membresía por empezar) no sale.
 */
export async function getPocasClases(max = 2): Promise<ClientePocasClases[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc("clientes_pocas_clases", { p_max: max });
  if (error) throw new Error(`No se pudo leer quién tiene pocas clases: ${error.message}`);
  return data.map((c) => ({
    id: c.cliente_id,
    nombre: c.nombre,
    telefono: c.telefono,
    plan: c.plan,
    vencimiento: c.vencimiento,
    quedan: c.quedan_reformer + c.quedan_mat,
  }));
}

export type SaldoClases = { tipo: "Reformer" | "Mat"; usadas: number; total: number };

/**
 * Las clases que le quedan HOY a un cliente, de cada tipo que trae su plan
 * (función `saldo_clases`, la misma que usa el área de cliente). Suma las
 * membresías que cubren hoy: si renovó antes de tiempo, puede haber dos.
 */
export async function getSaldoCliente(clienteId: string, hoy: string): Promise<SaldoClases[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc("saldo_clases", { p_cliente: clienteId });
  if (error) throw new Error(`No se pudo leer el saldo de clases: ${error.message}`);
  const deHoy = data.filter((m) => m.inicio <= hoy && hoy <= m.vencimiento);
  const suma = (f: (m: (typeof deHoy)[number]) => number) => deHoy.reduce((t, m) => t + f(m), 0);
  return (
    [
      { tipo: "Reformer", total: suma((m) => m.clases_reformer), usadas: suma((m) => m.usadas_reformer) },
      { tipo: "Mat", total: suma((m) => m.clases_mat), usadas: suma((m) => m.usadas_mat) },
    ] as const
  )
    .filter((s) => s.total > 0)
    .map((s) => ({ ...s }));
}

/**
 * El id en `equipo` de quien tiene la sesión (o `null`). La agenda lo usa para
 * dejar a una instructora marcar la asistencia de SUS clases, y solo de esas;
 * la base lo vuelve a comprobar en `marcar_asistencia`.
 */
export async function getMiEquipoId(): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc("mi_equipo_id");
  if (error) throw new Error(`No se pudo leer tu ficha del equipo: ${error.message}`);
  return data ?? null;
}

/**
 * Las clases de los próximos 14 días que todavía no han empezado ni se han
 * cancelado, para «Reservar clase» en la ficha de un cliente.
 */
export async function getClasesParaReservar(
  clienteId: string,
  hoy: string,
  ahora: string,
): Promise<ClaseParaReservar[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from("clases")
    .select("id, tipo, sala, fecha, hora_inicio, duracion_min, cupos, equipo!clases_instructora_id_fkey(nombre), segunda:equipo!clases_instructora2_id_fkey(nombre), reservas(cliente_id)")
    .eq("cancelada", false)
    .gte("fecha", hoy)
    .lte("fecha", sumarDias(hoy, 13))
    .order("fecha")
    .order("hora_inicio");
  if (error) throw new Error(`No se pudieron leer las próximas clases: ${error.message}`);
  return data
    .map((c) => {
      const horaInicio = c.hora_inicio.slice(0, 5);
      return {
        id: c.id,
        tipo: c.tipo,
        sala: c.sala as SalaId,
        fecha: c.fecha,
        horaInicio,
        horaFin: finDe(horaInicio, c.duracion_min),
        instructora: conInstructoras(c.equipo?.nombre ?? "Sin asignar", c.segunda?.nombre ?? null),
        libres: Math.max(0, c.cupos - c.reservas.length),
        yaReservada: c.reservas.some((r) => r.cliente_id === clienteId),
      };
    })
    .filter((c) => !yaEmpezo(c.fecha, c.horaInicio, hoy, ahora));
}

/** Las membresías de un cliente con lo que le queda de cada modalidad. */
export async function getMembresiasConSaldo(clienteId: string): Promise<MembresiaConSaldo[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc("saldo_clases", { p_cliente: clienteId });
  if (error) throw new Error(`No se pudo leer el saldo de clases: ${error.message}`);
  return data.map((m) => ({
    inicio: m.inicio,
    vencimiento: m.vencimiento,
    reformer: m.clases_reformer - m.usadas_reformer,
    mat: m.clases_mat - m.usadas_mat,
  }));
}

/** Cuántas clases del historial viajan a la ficha: las más recientes. */
const HISTORIAL_CLASES = 30;

/**
 * Las clases que ha reservado un cliente, de la más reciente a la más antigua,
 * con su asistencia. Incluye las próximas: en recepción también se pregunta
 * «¿cuándo viene?».
 */
export async function getHistorialClases(
  clienteId: string,
  hoy: string,
  ahora: string,
): Promise<ClaseDelCliente[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from("reservas")
    .select("id, asistencia, clases!inner(fecha, hora_inicio, tipo, cancelada, equipo!clases_instructora_id_fkey(nombre), segunda:equipo!clases_instructora2_id_fkey(nombre))")
    .eq("cliente_id", clienteId)
    // Ordena las RESERVAS por la fecha de su clase (relación a uno). Con
    // `referencedTable` solo se ordenaría dentro del embebido.
    .order("clases(fecha)", { ascending: false })
    .order("clases(hora_inicio)", { ascending: false })
    .limit(HISTORIAL_CLASES);
  if (error) throw new Error(`No se pudo leer el historial de clases: ${error.message}`);

  return data.map((r) => {
      const horaInicio = r.clases.hora_inicio.slice(0, 5);
      return {
        reservaId: r.id,
        fecha: r.clases.fecha,
        horaInicio,
        tipo: r.clases.tipo,
        instructora: conInstructoras(r.clases.equipo?.nombre ?? "Sin asignar", r.clases.segunda?.nombre ?? null),
        cancelada: r.clases.cancelada,
        empezada: yaEmpezo(r.clases.fecha, horaInicio, hoy, ahora),
        asistencia: r.asistencia,
      };
  });
}

/** Hasta dónde llega la página «Actividad»: un mes, y como mucho 300 avisos. */
export const DIAS_ACTIVIDAD = 30;
const MAX_ACTIVIDAD = 300;

/**
 * Los últimos movimientos de reservas (tabla `actividad_reservas`, nov 2026)
 * y hasta dónde los había visto quien mira.
 *
 * ⚠️ **Abrir la página los marca como vistos** (`marcar_actividad_vista`, que
 * devuelve la marca ANTERIOR: lo posterior a ella es lo nuevo). Va aquí, en el
 * servidor, y no en un efecto del navegador: así la campana baja a cero en la
 * misma navegación y no hay un parpadeo de «nuevos». Las precargas de los
 * enlaces no llegan hasta aquí: se paran en el `loading.tsx`.
 *
 * RLS decide qué llega: Administración y Recepción, todo; la instructora, lo
 * de sus clases.
 */
export async function getActividad(): Promise<{ avisos: AvisoReserva[]; vistoHasta: string }> {
  const supabase = await crearClienteServidor();
  const desde = new Date(Date.now() - DIAS_ACTIVIDAD * 86_400_000).toISOString();
  const [{ data: { user } }, visto, filas] = await Promise.all([
    supabase.auth.getUser(),
    supabase.rpc("marcar_actividad_vista"),
    supabase
      .from("actividad_reservas")
      .select(
        "id, creado_en, tipo, origen, hecho_por, hecho_por_nombre, cliente_id, cliente_nombre, clase_fecha, clase_hora, clase_tipo, anterior_fecha, anterior_hora, detalle",
      )
      .gte("creado_en", desde)
      .order("creado_en", { ascending: false })
      .limit(MAX_ACTIVIDAD),
  ]);
  if (filas.error) throw new Error(`No se pudo leer la actividad: ${filas.error.message}`);
  if (visto.error) console.error(`No se pudo marcar la actividad como vista: ${visto.error.message}`);

  return {
    vistoHasta: visto.data ?? new Date().toISOString(),
    avisos: filas.data.map((f) => ({
      id: f.id,
      creadoEn: f.creado_en,
      tipo: f.tipo,
      origen: f.origen,
      hechoPor: f.hecho_por_nombre,
      clienteId: f.cliente_id,
      cliente: f.cliente_nombre,
      clase: { fecha: f.clase_fecha, hora: f.clase_hora.slice(0, 5), tipo: f.clase_tipo },
      anterior:
        f.anterior_fecha && f.anterior_hora
          ? { fecha: f.anterior_fecha, hora: f.anterior_hora.slice(0, 5) }
          : null,
      detalle: f.detalle,
      mio: !!user && f.hecho_por === user.id,
    })),
  };
}

/**
 * Cuántos movimientos no ha visto quien tiene la sesión (la campana).
 * ⚠️ **No lanza**: es un número en la barra lateral, y si la base falla (o aún
 * no tiene la migración) el panel tiene que seguir abriéndose. Sin dato, cero.
 */
export async function getActividadSinVer(): Promise<number> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc("actividad_sin_ver");
  if (error) {
    console.error(`No se pudo contar la actividad sin ver: ${error.message}`);
    return 0;
  }
  return data ?? 0;
}
