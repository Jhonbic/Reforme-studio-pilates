"use client";

import { useRef, type KeyboardEvent } from "react";
import type { MiCuenta } from "@/lib/cliente/datos";

export type TipoVisto = "Todas" | MiCuenta["saldo"][number]["tipo"];

/** El id de la pestaña: lo usa el panel para `aria-labelledby`. */
export const idPestanaClase = (t: TipoVisto) => `pestana-clase-${t}`;
export const ID_PANEL_CLASES = "panel-clases-del-dia";

/**
 * «Todas · Reformer · Mat» en «Clases para ti», solo con un plan que trae más
 * de una modalidad (Fusión; dic 2026, decisión del usuario). Cada pestaña dice
 * cuántas clases le quedan de esa modalidad («Todas»: la suma).
 *
 * Mismo aspecto y misma accesibilidad que `PestanasModalidad` de Planes:
 * `tablist`, flechas izquierda/derecha (e Inicio/Fin) y solo la activa en el
 * orden de tabulación. Todas controlan el panel de las clases del día.
 */
export default function PestanasClase({
  opciones,
  activa,
  saldo,
  onCambiar,
}: {
  opciones: TipoVisto[];
  activa: TipoVisto;
  saldo: MiCuenta["saldo"];
  onCambiar: (t: TipoVisto) => void;
}) {
  const botones = useRef<Partial<Record<TipoVisto, HTMLButtonElement | null>>>({});

  function quedan(t: TipoVisto): number {
    return saldo.filter((s) => t === "Todas" || s.tipo === t).reduce((n, s) => n + Math.max(0, s.quedan), 0);
  }

  function alTeclear(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const n = opciones.length;
    const destino =
      e.key === "ArrowRight"
        ? (i + 1) % n
        : e.key === "ArrowLeft"
          ? (i - 1 + n) % n
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? n - 1
              : null;
    if (destino === null) return;
    e.preventDefault();
    const t = opciones[destino];
    onCambiar(t);
    botones.current[t]?.focus();
  }

  return (
    <div
      role="tablist"
      aria-label="Modalidad"
      className="mt-3 grid gap-1 rounded-full border border-beige bg-white p-1 shadow-soft sm:max-w-md"
      style={{ gridTemplateColumns: `repeat(${opciones.length}, minmax(0, 1fr))` }}
    >
      {opciones.map((t, i) => {
        const sel = t === activa;
        const q = quedan(t);
        return (
          <button
            key={t}
            ref={(el) => {
              botones.current[t] = el;
            }}
            type="button"
            role="tab"
            id={idPestanaClase(t)}
            aria-selected={sel}
            aria-controls={ID_PANEL_CLASES}
            tabIndex={sel ? 0 : -1}
            onClick={() => onCambiar(t)}
            onKeyDown={(e) => alTeclear(e, i)}
            className={`flex min-h-[52px] flex-col items-center justify-center rounded-full px-2 transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dorado ${
              sel ? "bg-verde text-arena" : "text-verde-700 hover:bg-arena"
            }`}
          >
            <span className="text-sm font-bold">{t}</span>
            <span className={`text-[11px] ${sel ? "text-beige/80" : "text-verde-300"}`}>
              {`${q} te ${q === 1 ? "queda" : "quedan"}`}
            </span>
          </button>
        );
      })}
    </div>
  );
}
