"use client";

import { useState } from "react";
import { DIAS_CORTOS, numeroDia } from "@/lib/admin/horario";
import type { ClasePasada, ClaseParaCliente } from "@/lib/cliente/datos";
import {
  calendarioMes,
  MESES_HISTORIAL,
  moverMes,
  tomadasEnMes,
  type MarcaDia,
} from "@/lib/cliente/inicio";

const NOMBRE_MES = new Intl.DateTimeFormat("es-CO", { month: "long", year: "numeric", timeZone: "UTC" });
const DIA_MES = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "long", timeZone: "UTC" });

function nombreMes(mes: string): string {
  const t = NOMBRE_MES.format(new Date(`${mes}-01T00:00:00Z`)).replace(" de ", " ");
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** Cómo se pinta cada marca. Nunca solo por color: relleno, trazo o anillo
 *  distintos, y el nombre accesible lo dice con palabras. */
const ESTILO: Record<MarcaDia, string> = {
  asistio: "bg-dorado text-verde-900",
  "sin-marcar": "bg-dorado/25 text-verde",
  "no-vino": "border border-dashed border-verde-300 text-verde-300 line-through",
  proxima: "ring-1 ring-inset ring-dorado text-verde",
};

const TEXTO: Record<MarcaDia, string> = {
  asistio: "asististe",
  "sin-marcar": "clase tomada",
  "no-vino": "no viniste",
  proxima: "clase reservada",
};

/** «Tomada» y no «Sin marcar» (dic 2026, decisión del usuario): pasar lista
 *  lo hace el estudio, y «sin marcar» no se entendía desde el lado del
 *  cliente. Es una clase que ya pasó, sin asistencia registrada. */
const LEYENDA: { marca: MarcaDia; texto: string }[] = [
  { marca: "asistio", texto: "Asististe" },
  { marca: "sin-marcar", texto: "Tomada" },
  { marca: "no-vino", texto: "No viniste" },
  { marca: "proxima", texto: "Reservada" },
];

/**
 * «Tus clases»: el calendario del mes con los días que vino, los que faltó y
 * los que tiene reservados, como «Mis asistencias» de la demo de adminGym.
 * Bajo el nombre del mes, en una línea pequeña, cuántas clases tomó (sin
 * racha; dic 2026: era un bloque aparte con una cifra grande y sobraba).
 *
 * Hoy va en negrita con un punto dorado debajo, no con un aro: el aro verde
 * se veía negro y el dorado ya significa «Reservada» (decisión del usuario).
 *
 * Es una `<table>`: un calendario son filas (semanas) por columnas (días), y
 * así un lector de pantalla lo recorre como tal.
 */
export default function HistorialMes({
  historial,
  agenda,
  hoy,
}: {
  historial: ClasePasada[];
  agenda: ClaseParaCliente[];
  hoy: string;
}) {
  const actual = hoy.slice(0, 7);
  const minimo = moverMes(actual, -(MESES_HISTORIAL - 1));
  const [mes, setMes] = useState(actual);

  const semanas = calendarioMes(mes, hoy, historial, agenda);
  const tomadas = tomadasEnMes(mes, historial);
  const flecha =
    "inline-flex size-11 items-center justify-center rounded-full border border-beige text-verde transition-colors duration-300 hover:border-dorado disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-beige";

  return (
    <section aria-labelledby="tus-clases" className="rounded-3xl border border-beige bg-white p-5 shadow-soft">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 id="tus-clases" className="eyebrow text-dorado-tinta">
            Tus clases
          </h2>
          {/* Mes y total juntos en la región viva: al cambiar de mes se
              anuncian los dos. */}
          <div aria-live="polite">
            <p className="mt-1 font-display text-2xl text-verde">{nombreMes(mes)}</p>
            <p className="mt-0.5 text-sm text-verde-700">
              {tomadas === 0
                ? "Ninguna clase tomada"
                : `${tomadas} ${tomadas === 1 ? "clase tomada" : "clases tomadas"}`}
            </p>
          </div>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            className={flecha}
            disabled={mes <= minimo}
            onClick={() => setMes(moverMes(mes, -1))}
            aria-label="Mes anterior"
          >
            <span aria-hidden="true">‹</span>
          </button>
          <button
            type="button"
            className={flecha}
            disabled={mes >= actual}
            onClick={() => setMes(moverMes(mes, 1))}
            aria-label="Mes siguiente"
          >
            <span aria-hidden="true">›</span>
          </button>
        </div>
      </div>

      <table className="mt-4 w-full table-fixed border-separate border-spacing-y-1 text-center">
        <caption className="sr-only">Tus clases de {nombreMes(mes)}</caption>
        <thead>
          <tr>
            {DIAS_CORTOS.map((d) => (
              <th key={d} scope="col" className="pb-1 text-[11px] font-normal uppercase tracking-wide text-verde-300">
                {d}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {semanas.map((semana, i) => (
            <tr key={i}>
              {semana.map((celda, j) =>
                celda ? (
                  <td key={celda.fecha} className="p-0">
                    <span
                      className={`relative mx-auto flex size-9 items-center justify-center rounded-full font-cifra text-sm ${
                        celda.marca ? ESTILO[celda.marca] : celda.esHoy ? "text-verde" : "text-verde-700"
                      } ${
                        celda.esHoy
                          ? `font-bold! after:absolute after:bottom-1 after:size-1 after:rounded-full ${
                              celda.marca === "asistio" ? "after:bg-verde-900" : "after:bg-dorado"
                            }`
                          : ""
                      }`}
                    >
                      <span aria-hidden="true">{numeroDia(celda.fecha)}</span>
                      <span className="sr-only">
                        {DIA_MES.format(new Date(`${celda.fecha}T00:00:00Z`))}
                        {celda.esHoy ? ", hoy" : ""}
                        {celda.marca ? `: ${TEXTO[celda.marca]}` : ""}
                        {celda.clases > 1 ? ` (${celda.clases} clases)` : ""}
                      </span>
                    </span>
                  </td>
                ) : (
                  <td key={`vacio-${j}`} aria-hidden="true" />
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-verde-700" aria-label="Leyenda">
        {LEYENDA.map((l) => (
          <li key={l.marca} className="flex items-center gap-1.5">
            <span aria-hidden="true" className={`inline-block size-3.5 rounded-full ${ESTILO[l.marca]}`} />
            {l.texto}
          </li>
        ))}
      </ul>
    </section>
  );
}
