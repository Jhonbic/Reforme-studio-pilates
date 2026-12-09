import { fecha as fechaCorta } from "@/lib/admin/format";
import { diaCorto, diaRelativo, diasEntre } from "@/lib/admin/horario";
import type { ClaseParaCliente } from "@/lib/cliente/datos";
import FilaDeslizable from "./FilaDeslizable";

/**
 * «Tus reservas» en «Reservar» (dic 2026, decisión del usuario): todas sus
 * próximas clases juntas, en una fila que se desliza de lado, y también las
 * que está esperando. Cada una abre su hoja (`HojaClase`), donde están
 * Cambiar, Cancelar y Salir de la lista de espera.
 *
 * La fila (`FilaDeslizable`) pone las flechas para el ratón y el ajuste.
 */
export default function MisReservas({
  clases,
  hoy,
  onAbrir,
}: {
  /** Reservadas y en espera, por fecha y hora. */
  clases: ClaseParaCliente[];
  hoy: string;
  onAbrir: (c: ClaseParaCliente) => void;
}) {
  if (clases.length === 0) return null;
  const reservadas = clases.filter((c) => c.reservada).length;

  return (
    <section aria-labelledby="mis-reservas">
      <FilaDeslizable
        snap
        titulo={
          <h2 id="mis-reservas" className="font-display text-2xl text-verde">
            Tus reservas <span className="font-cifra text-base text-verde-300">{reservadas}</span>
          </h2>
        }
      >
        <ul className="flex w-max gap-3">
          {clases.map((c) => {
            const suya = c.reservada;
            // «Hoy», «Mañana» o «vie 11 dic»: el día largo no cabe en la ficha.
            const dia =
              diasEntre(hoy, c.fecha) <= 1 ? diaRelativo(c.fecha, hoy) : `${diaCorto(c.fecha)} ${fechaCorta(c.fecha)}`;
            return (
              <li key={c.id} className="shrink-0 snap-start">
                <button
                  type="button"
                  onClick={() => onAbrir(c)}
                  aria-label={`${c.tipo}, ${dia.toLowerCase()} a las ${c.horaInicio} con ${c.instructora}: ${
                    suya ? "tu clase. Cambiar o cancelar" : `en lista de espera, puesto ${c.puestoEspera}`
                  }`}
                  className={`flex w-40 flex-col items-start gap-0.5 rounded-2xl border p-3.5 text-left transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dorado ${
                    suya
                      ? "border-verde bg-verde text-arena hover:bg-verde-700"
                      : "border-dorado/50 bg-white text-verde hover:bg-dorado/10"
                  }`}
                >
                  <span
                    className={`w-full truncate text-[11px] uppercase tracking-wider first-letter:uppercase ${
                      suya ? "text-dorado-light" : "text-dorado-tinta"
                    }`}
                  >
                    {dia}
                  </span>
                  <span className="font-cifra text-xl font-normal">{c.horaInicio}</span>
                  <span className={`w-full truncate text-sm ${suya ? "text-beige" : "text-verde-700"}`}>
                    {c.tipo} · {c.instructora.split(" ")[0]}
                  </span>
                  {!suya && <span className="text-xs text-dorado-tinta">En espera · {c.puestoEspera}.º</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </FilaDeslizable>
    </section>
  );
}
