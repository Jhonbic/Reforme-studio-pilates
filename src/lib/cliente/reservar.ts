import { diasEntre, sumarDias } from "@/lib/admin/horario";
import type { ClaseParaCliente, MiCuenta } from "@/lib/cliente/datos";
import { cubre } from "@/lib/cliente/inicio";

/**
 * Reglas de la vista «Reservar una clase» (nov 2026): qué puede hacer el
 * cliente con cada clase, qué semanas y horas se pintan. Funciones puras, con
 * tests (`reservar.test.ts`). Las usan la tarjeta de cada clase, la hoja de
 * confirmación y la tira de días, así que no pueden contradecirse.
 *
 * Solo ANUNCIAN lo que la base comprobará al pulsar (`reservar_mi_clase`,
 * `unirme_lista_espera`…): la regla de verdad está allí.
 */

export type EstadoParaMi =
  /** Puede reservarla ya. */
  | "disponible"
  /** Ya es suya. */
  | "reservada"
  /** Está en su lista de espera. */
  | "espera"
  /** Llena, pero podría entrar si alguien cancela: lista de espera. */
  | "llena-espera"
  /** Llena y además no podría entrar (sin plan o sin clases). */
  | "llena"
  /** Su plan no cubre ese día. */
  | "sin-plan"
  /** Le cubre, pero ya gastó las clases de esa modalidad. */
  | "sin-clases"
  /** Las privadas se piden en recepción. */
  | "privada";

/**
 * Qué puede hacer con esta clase. El orden de las comprobaciones ES la regla:
 * lo suyo primero (reservada, en espera); luego lo que impide reservar sin
 * remedio (privada, sin plan, sin clases); y la llena al final, porque una
 * llena que podría reservar se ofrece con lista de espera.
 */
export function estadoParaMi(c: ClaseParaCliente, cobertura: MiCuenta["cobertura"]): EstadoParaMi {
  if (c.reservada) return "reservada";
  if (c.puestoEspera !== null) return "espera";
  if (c.disponibles === null) return "privada";
  const llena = c.libres <= 0;
  if (!cubre(cobertura, c.fecha)) return llena ? "llena" : "sin-plan";
  if (c.disponibles <= 0) return llena ? "llena" : "sin-clases";
  return llena ? "llena-espera" : "disponible";
}

/** Lo que se puede pedir con un toque (reservar o apuntarse a la espera). */
export function esAccionable(e: EstadoParaMi): boolean {
  return e === "disponible" || e === "llena-espera";
}

/** El texto corto del bloque: siempre con palabras, nunca solo color. */
export function textoEstado(e: EstadoParaMi, c: ClaseParaCliente): string {
  switch (e) {
    case "disponible":
      return `${c.libres} ${c.libres === 1 ? "libre" : "libres"}`;
    case "reservada":
      return "✓ Tu clase";
    case "espera":
      return `En espera · ${c.puestoEspera}.º`;
    case "llena-espera":
      return "Llena · lista de espera";
    case "llena":
      return "Llena";
    case "sin-plan":
      return "Sin plan ese día";
    case "sin-clases":
      return `Sin clases de ${c.tipo}`;
    case "privada":
      return "En recepción";
  }
}

/**
 * ¿Falta más que el plazo de cancelación? `ahoraMin` en minutos desde las
 * 00:00 de hoy. Cuenta los días de diferencia: con un plazo de 24 h, una clase
 * de mañana a las 07:00 ya no se cancela a las 08:00 de hoy.
 */
export function cancelable(
  c: { fecha: string; horaInicio: string },
  hoy: string,
  ahoraMin: number,
  horas: number,
): boolean {
  const [h, m] = c.horaInicio.split(":").map(Number);
  const faltan = diasEntre(hoy, c.fecha) * 24 * 60 + h * 60 + m - ahoraMin;
  return faltan > horas * 60;
}

/** Días de agenda que ve el cliente: dos semanas desde hoy. La función de la
 *  base corta en cuatro, por si un día se amplía. Vive aquí y no en `datos.ts`
 *  porque la tira de días (cliente) también la necesita. */
export const DIAS_AGENDA_CLIENTE = 14;

/** Los días de la tira de «Reservar», de hoy en adelante. */
export function diasDeTira(hoy: string, n = DIAS_AGENDA_CLIENTE): string[] {
  return Array.from({ length: n }, (_, i) => sumarDias(hoy, i));
}

/** Las modalidades de su plan: las que tienen alguna clase incluida (un plan
 *  de Mat no trae Reformer; uno de Fusión, las dos). */
export function modalidadesDe(saldo: MiCuenta["saldo"]): MiCuenta["saldo"][number]["tipo"][] {
  return saldo.filter((s) => s.total > 0).map((s) => s.tipo);
}

/**
 * ¿Se enseña de entrada? (dic 2026, decisión del usuario: «solo las que
 * puedes reservar»). Lo suyo siempre; del resto, las de su modalidad en días
 * que su plan cubre, aunque estén llenas o ya haya gastado las clases (ahí se
 * lee el porqué). Lo demás (otras modalidades, privadas, días sin plan) sale
 * con «Ver todas las clases».
 */
export function esParaMi(
  c: ClaseParaCliente,
  cobertura: MiCuenta["cobertura"],
  modalidades: ClaseParaCliente["tipo"][],
): boolean {
  if (c.reservada || c.puestoEspera !== null) return true;
  return modalidades.includes(c.tipo) && cubre(cobertura, c.fecha);
}

/**
 * El día que se abre al entrar: hoy si hoy tiene alguna clase suya o que
 * pueda reservar; si no, el primero que la tenga; y si no hay nada, hoy.
 */
export function diaInicial(hoy: string, agenda: ClaseParaCliente[], cobertura: MiCuenta["cobertura"]): string {
  const util = (c: ClaseParaCliente) => c.reservada || esAccionable(estadoParaMi(c, cobertura));
  if (agenda.some((c) => c.fecha === hoy && util(c))) return hoy;
  return agenda.find(util)?.fecha ?? hoy;
}

/**
 * Cambiar una reserva (dic 2026, decisión del usuario: primero el día, luego
 * la hora, en vez de un desplegable con las dos semanas enteras). Los días con
 * alguna clase a la que pueda cambiarla, en orden, con cuántas hay en cada uno.
 */
export function diasConOpciones(destinos: ClaseParaCliente[]): { dias: string[]; porDia: Record<string, number> } {
  const porDia: Record<string, number> = {};
  for (const o of destinos) porDia[o.fecha] = (porDia[o.fecha] ?? 0) + 1;
  return { dias: Object.keys(porDia).sort(), porDia };
}

/** El día con el que abre el cambio: el de la reserva, si ese día hay otra
 *  hora a la que pasarla (lo más habitual: «mejor a las 8»); si no, el primero
 *  que tenga alguna. `null` si no hay ninguna. */
export function diaInicialCambio(reserva: ClaseParaCliente, destinos: ClaseParaCliente[]): string | null {
  const { dias } = diasConOpciones(destinos);
  return dias.includes(reserva.fecha) ? reserva.fecha : (dias[0] ?? null);
}
