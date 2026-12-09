import type { ReactNode } from "react";
import { diaCorto, diaRelativo, numeroDia } from "@/lib/admin/horario";
import FilaDeslizable from "./FilaDeslizable";

/**
 * Los catorce días de la agenda en una sola tira que se desliza de lado (dic
 * 2026, decisión del usuario: sustituye a la semana con flechas ‹ › más siete
 * días, que eran dos niveles para lo mismo). Cada día dice, con palabras,
 * cuántas clases puede reservar. Sin el punto dorado de «tienes clase» que
 * tuvo un momento (decisión del usuario: sobraba; sus clases ya están en «Tus
 * reservas»).
 *
 * Al cambiar de día, la tira se desplaza para dejarlo a la vista (`centrar`).
 *
 * La usa también la hoja de la clase al cambiar una reserva, contando
 * «horarios» a los que pasarla (`unidad="horario"`).
 */
export default function TiraDias({
  titulo,
  entre,
  dias,
  dia,
  hoy,
  reservables,
  onDia,
  unidad = "clase",
}: {
  /** El título de la sección, en la línea de las flechas. */
  titulo: ReactNode;
  /** Entre el título y la tira: las pestañas de modalidad, si las hay. */
  entre?: ReactNode;
  dias: string[];
  dia: string;
  hoy: string;
  /** Clases que puede reservar (o pedir en espera) cada día. */
  reservables: Record<string, number>;
  onDia: (dia: string) => void;
  /** Qué se cuenta: clases para reservar u horarios a los que cambiar. */
  unidad?: "clase" | "horario";
}) {
  const cuenta = (n: number) => `${n} ${unidad}${n === 1 ? "" : "s"}`;
  const ninguna = unidad === "clase" ? "ninguna clase para reservar" : "ningún horario al que cambiar";
  const para = unidad === "clase" ? "para reservar" : "a los que cambiar";
  return (
    <FilaDeslizable centrar={dia} titulo={titulo} entre={entre}>
      <div role="group" aria-label="Elegir día" className="flex w-max gap-2">
        {dias.map((d) => {
          const activo = d === dia;
          const n = reservables[d] ?? 0;
          return (
            <button
              key={d}
              type="button"
              aria-pressed={activo}
              onClick={() => onDia(d)}
              aria-label={`${diaRelativo(d, hoy)}: ${n === 0 ? ninguna : `${cuenta(n)} ${para}`}`}
              className={`relative flex min-h-[76px] w-16 shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dorado ${
                activo
                  ? "border-verde bg-verde text-arena"
                  : `${d === hoy ? "border-dorado" : "border-beige"} bg-white text-verde hover:border-dorado`
              }`}
            >
              <span aria-hidden="true" className={`text-[11px] uppercase ${activo ? "text-beige" : "text-verde-300"}`}>
                {d === hoy ? "Hoy" : diaCorto(d)}
              </span>
              <span aria-hidden="true" className="font-cifra text-xl leading-none font-normal">
                {numeroDia(d)}
              </span>
              <span
                aria-hidden="true"
                className={`text-[11px] ${activo ? "text-dorado-light" : n === 0 ? "text-verde-300" : "text-dorado-tinta"}`}
              >
                {n === 0 ? "—" : cuenta(n)}
              </span>
            </button>
          );
        })}
      </div>
    </FilaDeslizable>
  );
}
