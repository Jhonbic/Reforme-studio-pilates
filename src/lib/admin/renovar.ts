import { sumarDias } from "./horario";

/** Cuándo empieza un plan que se vende: el día del pago, o al acabar el actual. */
export type Empieza = "hoy" | "al_acabar";

/**
 * Lo que se sugiere al cobrar (dic 2026, pedido del estudio). Si no tiene
 * plan vivo o ya gastó sus clases, hoy: si no, quien se acaba las 4 clases en
 * una semana tendría que esperar a fin de mes para usar las que paga. Si aún
 * le quedan, al acabar el actual: así no pierde días del plan nuevo.
 *
 * @param vencimiento el de su última membresía, o "" si nunca tuvo.
 * @param clasesQuedan las que le quedan hoy, sumando sus membresías vigentes.
 */
export function empiezaSugerido(vencimiento: string, clasesQuedan: number, hoy: string): Empieza {
  return tienePlanVivo(vencimiento, hoy) && clasesQuedan > 0 ? "al_acabar" : "hoy";
}

/** Tiene una membresía que no ha vencido: solo entonces hay algo que elegir. */
export function tienePlanVivo(vencimiento: string, hoy: string): boolean {
  return vencimiento !== "" && vencimiento >= hoy;
}

/**
 * El día en que empieza, con la misma regla que `registrar_membresia` (la
 * fuente de verdad es la base; esto es el anuncio antes de cobrar).
 */
export function inicioDeMembresia(empieza: Empieza, vencimiento: string, hoy: string): string {
  if (empieza === "hoy" || vencimiento === "") return hoy;
  const despues = sumarDias(vencimiento, 1);
  return despues > hoy ? despues : hoy;
}
