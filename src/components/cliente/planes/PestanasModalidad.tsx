"use client";

import { useRef, type KeyboardEvent } from "react";
import { moneda } from "@/lib/admin/format";
import type { ModalidadPlan } from "@/lib/admin/types";

/**
 * Las pestañas Mat · Reformer · Fusión del catálogo de planes, cada una con
 * «desde $X». Sin ★ para la del destacado (decisión del usuario, dic 2026):
 * el destacado ya se distingue por su cinta dentro de la pestaña. Las usa
 * `CarruselPlanes`, en la portada y en el área de cliente.
 *
 * Pestañas ARIA de verdad: `tablist`, flechas izquierda/derecha para moverse
 * (y Inicio/Fin), y solo la pestaña activa en el orden de tabulación. Cada
 * pestaña controla el panel `panel-<modalidad>` y se llama
 * `pestana-<modalidad>`: los paneles los pinta quien la usa.
 *
 * La pastilla verde de la elegida es UNA sola que se desliza de una pestaña
 * a otra (dic 2026, decisión del usuario: «efecto smooth»), quieta con
 * `prefers-reduced-motion`.
 */
export default function PestanasModalidad({
  modalidades,
  planes,
  activa,
  onCambiar,
}: {
  modalidades: ModalidadPlan[];
  planes: { modalidad: ModalidadPlan; precio: number }[];
  activa: ModalidadPlan;
  onCambiar: (m: ModalidadPlan) => void;
}) {
  const botones = useRef<Partial<Record<ModalidadPlan, HTMLButtonElement | null>>>({});

  function alTeclear(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const destino =
      e.key === "ArrowRight"
        ? (i + 1) % modalidades.length
        : e.key === "ArrowLeft"
          ? (i - 1 + modalidades.length) % modalidades.length
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? modalidades.length - 1
              : null;
    if (destino === null) return;
    e.preventDefault();
    const m = modalidades[destino];
    onCambiar(m);
    botones.current[m]?.focus();
  }

  const n = modalidades.length;
  const i = Math.max(0, modalidades.indexOf(activa));

  return (
    <div
      role="tablist"
      aria-label="Modalidad"
      className="relative grid grid-cols-3 gap-1 rounded-full border border-beige bg-white p-1 shadow-soft sm:mx-auto sm:max-w-xl"
      style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
    >
      {/* La pastilla de la elegida: mide una columna (el ancho menos el
          relleno de 0,25rem a cada lado y los huecos de 0,25rem) y se desplaza
          columna a columna. */}
      <span
        aria-hidden="true"
        className="absolute inset-y-1 left-1 rounded-full bg-verde shadow-soft transition-transform duration-500 ease-[var(--ease-smooth)] motion-reduce:transition-none"
        style={{
          width: `calc((100% - 0.5rem - ${n - 1} * 0.25rem) / ${n})`,
          transform: `translateX(calc(${i} * (100% + 0.25rem)))`,
        }}
      />
      {modalidades.map((m, j) => {
        const sel = m === activa;
        const delGrupo = planes.filter((p) => p.modalidad === m);
        const desde = Math.min(...delGrupo.map((p) => p.precio));
        return (
          <button
            key={m}
            ref={(el) => {
              botones.current[m] = el;
            }}
            type="button"
            role="tab"
            id={`pestana-${m}`}
            aria-selected={sel}
            aria-controls={`panel-${m}`}
            tabIndex={sel ? 0 : -1}
            onClick={() => onCambiar(m)}
            onKeyDown={(e) => alTeclear(e, j)}
            className={`relative flex min-h-[52px] flex-col items-center justify-center rounded-full px-2 transition-colors duration-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dorado ${
              sel ? "text-arena" : "text-verde-700 hover:bg-arena/70"
            }`}
          >
            <span className="text-sm font-bold">{m}</span>
            <span className={`text-[11px] transition-colors duration-500 ${sel ? "text-beige/80" : "text-verde-300"}`}>
              desde <span className="font-cifra">{moneda(desde)}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
