"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { contarActividadSinVer, leerActividad, type DatosActividad } from "@/lib/admin/acciones";

/** Cada cuánto pregunta la campana. Un minuto: es un estudio, no una bolsa. */
const CADA_MS = 60_000;

/** Lo que tiene el panel: nada aún, cargando, los movimientos o un error. */
export type EstadoPanel =
  | { fase: "cargando"; datos: DatosActividad | null }
  | { fase: "listo"; datos: DatosActividad }
  | { fase: "error"; error: string; datos: DatosActividad | null };

type Actividad = {
  sinVer: number;
  /** Vuelve a preguntar ya, sin esperar al minuto. */
  refrescar: () => void;
  /** El panel de Actividad (dic 2026; antes una página). */
  abierto: boolean;
  panel: EstadoPanel | null;
  abrir: () => void;
  cerrar: () => void;
  /** Vuelve a leer los movimientos con el panel abierto («Hay N nuevos · Ver»). */
  recargar: () => void;
};

const ActividadContext = createContext<Actividad>({
  sinVer: 0,
  refrescar: () => {},
  abierto: false,
  panel: null,
  abrir: () => {},
  cerrar: () => {},
  recargar: () => {},
});

/**
 * Cuántos movimientos de reservas no ha visto quien mira el panel (la campana
 * de la cabecera en el móvil y de la barra lateral en escritorio leen de
 * aquí), y el panel de Actividad que abre la campana.
 *
 * ⚠️ **Pregunta cada minuto, sin servicios externos** (decisión del usuario:
 * «en la web, sin meternos con servicios externos»). Se podría escuchar a la
 * base en vivo (Supabase Realtime), pero un minuto de retraso no cambia nada
 * en recepción y así no hay conexión abierta que vigilar.
 * - Con la pestaña oculta no pregunta; al volver a ella, sí.
 * - Al cambiar de página también.
 * - Al abrir el panel, después de marcar lo visto, también.
 * - El primer número llega del layout (servidor): sin parpadeo al cargar.
 */
export function ActividadProvider({ inicial, children }: { inicial: number; children: ReactNode }) {
  const [sinVer, setSinVer] = useState(inicial);
  const pathname = usePathname();
  const primera = useRef(true);
  // El número de la última pregunta: si dos se cruzan, gana la más reciente.
  const turno = useRef(0);

  const refrescar = useCallback(() => {
    if (document.visibilityState !== "visible") return;
    const mio = ++turno.current;
    contarActividadSinVer()
      .then((n) => {
        if (mio === turno.current) setSinVer(n);
      })
      // Sin red no pasa nada: el siguiente minuto vuelve a intentarlo.
      .catch(() => {});
  }, []);

  useEffect(() => {
    const preguntar = refrescar;

    // Al montar ya está el número del servidor; después de cada navegación, no.
    if (primera.current) primera.current = false;
    else preguntar();

    const intervalo = window.setInterval(preguntar, CADA_MS);
    document.addEventListener("visibilitychange", preguntar);
    return () => {
      window.clearInterval(intervalo);
      document.removeEventListener("visibilitychange", preguntar);
    };
  }, [pathname, refrescar]);

  /* El panel. Se lee al ABRIR (desde el clic, no desde un efecto): leer marca
     lo visto en el servidor, así que solo debe pasar cuando alguien lo mira.
     Después se vuelve a preguntar el número, que baja a cero. Lo de la
     apertura anterior se queda a la vista mientras carga: no parpadea. */
  const [abierto, setAbierto] = useState(false);
  const [panel, setPanel] = useState<EstadoPanel | null>(null);
  const lectura = useRef(0);

  const recargar = useCallback(() => {
    const mia = ++lectura.current;
    setPanel((p) => ({ fase: "cargando", datos: p?.datos ?? null }));
    leerActividad()
      .then((r) => {
        if (mia !== lectura.current) return;
        setPanel((p) =>
          r.ok ? { fase: "listo", datos: r.datos } : { fase: "error", error: r.error, datos: p?.datos ?? null },
        );
        refrescar();
      })
      .catch(() => {
        if (mia !== lectura.current) return;
        setPanel((p) => ({ fase: "error", error: "Sin conexión. Inténtalo de nuevo.", datos: p?.datos ?? null }));
      });
  }, [refrescar]);

  const abrir = useCallback(() => {
    setAbierto(true);
    recargar();
  }, [recargar]);
  const cerrar = useCallback(() => setAbierto(false), []);

  const valor = useMemo(
    () => ({ sinVer, refrescar, abierto, panel, abrir, cerrar, recargar }),
    [sinVer, refrescar, abierto, panel, abrir, cerrar, recargar],
  );
  return <ActividadContext.Provider value={valor}>{children}</ActividadContext.Provider>;
}

export function useActividad(): Actividad {
  return useContext(ActividadContext);
}

/** «3» o «99+»: el número de la campana. */
export function numeroCampana(n: number): string {
  return n > 99 ? "99+" : String(n);
}
