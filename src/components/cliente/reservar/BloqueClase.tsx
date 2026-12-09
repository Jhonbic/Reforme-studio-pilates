import type { ClaseParaCliente } from "@/lib/cliente/datos";
import { textoEstado, type EstadoParaMi } from "@/lib/cliente/reservar";

const APAGADA: EstadoParaMi[] = ["llena", "sin-plan", "sin-clases", "privada"];

/** Lo que dice la pastilla de la derecha. Sin pastilla, la clase no admite
 *  nada con un toque (el porqué está en la línea de estado). */
const ACCION: Partial<Record<EstadoParaMi, string>> = {
  disponible: "Reservar",
  "llena-espera": "En espera",
  reservada: "Gestionar",
  espera: "Ver",
};

/**
 * Una clase del día en «Reservar» (dic 2026, decisión del usuario: sustituye
 * a la tabla Hora × Reformer × Mat). Hora grande a la izquierda, tipo e
 * instructora, el estado con palabras («5 libres», «Sin clases de Reformer»)
 * y, a la derecha, lo que se puede hacer.
 *
 * Es UN botón que abre la hoja de la clase (`HojaClase`), donde se confirma:
 * la pastilla «Reservar» es un `<span>`, no un segundo botón dentro. Las que
 * no se pueden reservar se ven apagadas, pero se pueden tocar para leer el
 * porqué en la hoja.
 */
export default function BloqueClase({
  clase,
  estado,
  onAbrir,
}: {
  clase: ClaseParaCliente;
  estado: EstadoParaMi;
  onAbrir: (c: ClaseParaCliente) => void;
}) {
  const suya = estado === "reservada";
  const apagada = APAGADA.includes(estado);
  const texto = textoEstado(estado, clase);
  const accion = ACCION[estado];
  /* «En espera» a secas (dic 2026, decisión del usuario) se oiría como «ya
     estás esperando»: al lector de pantalla se le dice la acción entera. */
  const accionOida = estado === "llena-espera" ? "Unirme a la lista de espera" : accion;

  return (
    <button
      type="button"
      onClick={() => onAbrir(clase)}
      aria-label={`${clase.tipo} a las ${clase.horaInicio} con ${clase.instructora}: ${texto}${accionOida ? `. ${accionOida}` : ""}`}
      className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dorado ${
        suya
          ? "border-verde bg-verde text-arena hover:bg-verde-700"
          : apagada
            ? "border-beige bg-arena/50 text-verde-300 hover:bg-arena"
            : estado === "espera"
              ? "border-dorado/50 bg-dorado/10 text-verde hover:bg-dorado/15"
              : "border-beige bg-white text-verde shadow-soft hover:border-dorado"
      }`}
    >
      <span aria-hidden="true" className="flex w-14 shrink-0 flex-col">
        <span className="font-cifra text-xl leading-tight font-normal">{clase.horaInicio}</span>
        <span className={`font-cifra text-xs ${suya ? "text-beige/80" : "text-verde-300"}`}>{clase.horaFin}</span>
      </span>
      <span aria-hidden="true" className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={`truncate text-sm font-bold ${suya ? "text-arena" : apagada ? "" : "text-verde"}`}>
          {clase.tipo} · <span className="font-normal">{clase.instructora.split(" ")[0]}</span>
        </span>
        <span
          className={`flex items-center gap-1.5 truncate text-xs ${
            suya
              ? "text-dorado-light"
              : estado === "disponible" || estado === "espera"
                ? "text-dorado-tinta"
                : apagada
                  ? "text-verde-300"
                  : "text-verde-700"
          }`}
        >
          {estado === "disponible" && <span className="size-1.5 shrink-0 rounded-full bg-dorado" />}
          <span className="truncate">{texto}</span>
        </span>
      </span>
      {accion && (
        <span
          aria-hidden="true"
          /* Todas del mismo ancho y alto (dic 2026, decisión del usuario):
             «Reservar», «En espera» y «Gestionar» quedan en columna. */
          className={`inline-flex w-28 shrink-0 justify-center rounded-full border py-2 text-sm font-medium ${
            estado === "disponible"
              ? "border-verde bg-verde text-arena"
              : suya
                ? "border-arena/40 text-arena"
                : "border-verde/30 text-verde-700"
          }`}
        >
          {accion}
        </span>
      )}
    </button>
  );
}
