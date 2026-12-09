import { diaRelativo } from "@/lib/admin/horario";
import type { ClaseParaCliente } from "@/lib/cliente/datos";
import type { EstadoParaMi } from "@/lib/cliente/reservar";
import BloqueClase from "./BloqueClase";
import { ID_PANEL_CLASES, idPestanaClase, type TipoVisto } from "./PestanasClase";

const ENLACE = "inline-flex min-h-[44px] items-center text-sm text-dorado-tinta underline-offset-4 hover:underline";

/**
 * Las clases del día elegido en «Reservar». De entrada, solo las suyas y las
 * de su modalidad en días que su plan cubre (`esParaMi`, dic 2026, decisión
 * del usuario); «Ver todas las clases» enseña también el resto, apagadas y
 * con su porqué. Sin plan, todo se ve desde el principio (`verTodas`).
 */
export default function ClasesDelDia({
  dia,
  hoy,
  clases,
  paraMi,
  estadoDe,
  verTodas,
  onVerTodas,
  onAbrir,
  pestana,
}: {
  dia: string;
  hoy: string;
  /** Todas las clases de ese día, por hora. */
  clases: ClaseParaCliente[];
  paraMi: (c: ClaseParaCliente) => boolean;
  estadoDe: (c: ClaseParaCliente) => EstadoParaMi;
  verTodas: boolean;
  onVerTodas: (v: boolean) => void;
  onAbrir: (c: ClaseParaCliente) => void;
  /** La pestaña de modalidad elegida, si hay pestañas (plan Fusión). */
  pestana?: TipoVisto;
}) {
  const deTipo = pestana && pestana !== "Todas" ? ` de ${pestana}` : "";
  const mias = clases.filter(paraMi);
  const otras = clases.filter((c) => !paraMi(c));
  const lista = (cs: ClaseParaCliente[]) => (
    <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {cs.map((c) => (
        <li key={c.id} className="min-w-0">
          <BloqueClase clase={c} estado={estadoDe(c)} onAbrir={onAbrir} />
        </li>
      ))}
    </ul>
  );

  return (
    <div
      id={ID_PANEL_CLASES}
      {...(pestana ? { role: "tabpanel", "aria-labelledby": idPestanaClase(pestana) } : {})}
      className="space-y-3"
    >
      <h3 aria-live="polite" className="text-sm font-bold text-verde first-letter:uppercase">
        {diaRelativo(dia, hoy)}
      </h3>

      {clases.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-beige bg-white/60 p-5 text-center text-sm text-verde-700">
          Este día no hay clases{deTipo}.
        </p>
      ) : (
        <>
          {mias.length > 0
            ? lista(mias)
            : !verTodas && (
                <p className="rounded-2xl border border-dashed border-beige bg-white/60 p-5 text-center text-sm text-verde-700">
                  Este día no hay clases{deTipo} para tu plan.
                </p>
              )}

          {otras.length > 0 &&
            (verTodas ? (
              <>
                {mias.length > 0 && (
                  <p className="pt-2 text-xs uppercase tracking-wider text-verde-300">Otras clases</p>
                )}
                {lista(otras)}
                {mias.length > 0 && (
                  <button type="button" onClick={() => onVerTodas(false)} className={ENLACE}>
                    Ver solo las de tu plan
                  </button>
                )}
              </>
            ) : (
              <button type="button" onClick={() => onVerTodas(true)} className={ENLACE}>
                Ver todas las clases ({otras.length} más)
              </button>
            ))}
        </>
      )}
    </div>
  );
}
