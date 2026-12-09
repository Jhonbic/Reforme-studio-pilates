import type { PlanParaTarjeta } from "@/components/cliente/planes/TarjetaPlanCliente";
import { precioDeVenta } from "@/lib/admin/campana";
import { moneda } from "@/lib/admin/format";
import type { PlanALaVenta } from "@/lib/admin/planesVenta";
import type { ModalidadPlan } from "@/lib/admin/types";
import { enlaceWhatsApp } from "@/lib/admin/whatsapp";
import { TELEFONO_ESTUDIO } from "@/lib/contacto";

/** El orden de las pestañas de «Planes». */
export const MODALIDADES: ModalidadPlan[] = ["Mat", "Reformer", "Fusión"];

type ConClases = { clasesReformer: number; clasesMat: number; caracteristicas: string[] };

/**
 * Lo que incluye un plan, como lista con ✓ en su tarjeta (al estilo de los
 * beneficios de DEMO adminGym): las clases de cada tipo, el precio por clase
 * y lo que Administración haya escrito en «Características». La vigencia no:
 * va en la pastilla de la cabecera.
 */
export function beneficiosDe(p: ConClases, precio: number): string[] {
  const total = p.clasesReformer + p.clasesMat;
  return [
    p.clasesReformer > 0 ? `${p.clasesReformer} ${p.clasesReformer === 1 ? "clase" : "clases"} de Reformer` : null,
    p.clasesMat > 0 ? `${p.clasesMat} ${p.clasesMat === 1 ? "clase" : "clases"} de Mat` : null,
    total > 0 ? `${moneda(Math.round(precio / total))} por clase` : null,
    ...p.caracteristicas.map((c) => c.trim()).filter(Boolean),
  ].filter((b): b is string => b !== null);
}

/**
 * La pestaña que se abre al entrar: la de SU plan si tiene uno a la venta
 * (viene a renovar); si no, la del plan destacado; si no, la primera con
 * planes.
 */
export function pestanaInicial(
  planes: { nombre: string; modalidad: ModalidadPlan; destacado: boolean }[],
  planActual: string | null,
): ModalidadPlan {
  const suyo = planes.find((p) => p.nombre === planActual);
  if (suyo) return suyo.modalidad;
  const destacado = planes.find((p) => p.destacado);
  if (destacado) return destacado.modalidad;
  return MODALIDADES.find((m) => planes.some((p) => p.modalidad === m)) ?? "Mat";
}

/** «8 de Reformer + 4 de Mat», para el mensaje de WhatsApp. */
export function clasesDe(p: { clasesReformer: number; clasesMat: number }): string {
  return [
    p.clasesReformer > 0 ? `${p.clasesReformer} de Reformer` : null,
    p.clasesMat > 0 ? `${p.clasesMat} de Mat` : null,
  ]
    .filter(Boolean)
    .join(" + ");
}

/**
 * Un plan a la venta → lo que pinta su tarjeta, con el mensaje de WhatsApp ya
 * escrito. Lo usan el área de cliente y la portada, así las dos dicen el
 * mismo precio y la misma oferta.
 *
 * - `pctApertura`: el % de la campaña de apertura para ESTE plan, o `null`
 *   (no corre, el plan no entra o la persona ya no tiene derecho). Manda
 *   sobre el descuento propio del plan: no se suman.
 * - `quien`: «soy Laura (laura@…)» en el área de cliente; en la portada no
 *   se sabe quién es y el mensaje empieza por «Hola, me interesa…».
 */
export function aTarjetaPlan(
  p: PlanALaVenta,
  opciones: { pctApertura: number | null; hastaCampana: string | null; quien?: string; actual?: boolean },
): PlanParaTarjeta {
  const { pctApertura, hastaCampana, quien, actual = false } = opciones;
  const oferta =
    pctApertura !== null
      ? { pct: pctApertura, hasta: hastaCampana, nombre: "Apertura" }
      : p.descuento
        ? { pct: p.descuento.pct, hasta: p.descuento.hasta, nombre: "Precio especial" }
        : null;
  const precio = precioDeVenta(p, pctApertura);
  const mensaje =
    `Hola, ${quien ? `soy ${quien}. Me` : "me"} interesa el plan ${p.nombre}` +
    ` de ${p.modalidad} (${clasesDe(p)}, ${moneda(precio)}` +
    (pctApertura !== null
      ? ` con el ${pctApertura} % de apertura`
      : oferta
        ? ` con el ${oferta.pct} % de descuento`
        : "") +
    `). ¿Me ayudas a activarlo?`;
  return {
    id: p.id,
    nombre: p.nombre,
    modalidad: p.modalidad,
    vigenciaDias: p.vigenciaDias,
    precio,
    precioLista: p.precioLista,
    oferta,
    beneficios: beneficiosDe(p, precio),
    resumen: [
      p.clasesReformer > 0 ? `${p.clasesReformer} Reformer` : null,
      p.clasesMat > 0 ? `${p.clasesMat} Mat` : null,
    ]
      .filter(Boolean)
      .join(" + "),
    porClase: p.clasesReformer + p.clasesMat > 0 ? Math.round(precio / (p.clasesReformer + p.clasesMat)) : null,
    destacado: p.destacado,
    actual,
    enlace: enlaceWhatsApp(TELEFONO_ESTUDIO, mensaje),
  };
}
