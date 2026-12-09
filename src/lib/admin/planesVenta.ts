import { descuentoVigente, precioVigente, type Descuento } from "./descuento";
import type { ModalidadPlan } from "./types";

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

/** Las columnas de `planes` que hacen falta (las mismas que devuelve
 *  `planes_publicos()` para la portada). */
export type FilaPlanALaVenta = {
  id: string;
  nombre: string;
  precio: number;
  vigencia_dias: number;
  modalidad: ModalidadPlan;
  clases_reformer: number;
  clases_mat: number;
  descuento_pct: number | null;
  descuento_hasta: string | null;
  destacado: boolean;
  caracteristicas: string[];
};

/**
 * Fila de la base → plan a la venta. `hoy` es el de Bogotá: el mismo día con
 * el que la base decide si el descuento sigue vigente al cobrar
 * (`precio_vigente`). Una sola cuenta para el panel, el área de cliente y la
 * portada.
 */
export function aPlanALaVenta(p: FilaPlanALaVenta, hoy: string): PlanALaVenta {
  return {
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
  };
}
