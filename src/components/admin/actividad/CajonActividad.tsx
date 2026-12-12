"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Pastilla, { TONO_ESTADO } from "@/components/admin/Pastilla";
import { useActividad } from "@/context/ActividadContext";
import {
  ETIQUETA_TIPO,
  FILTROS_TIPO,
  agruparPorDia,
  contarPorTipo,
  cuandoEsLaClase,
  cuandoPaso,
  esNuevo,
  filtrarAvisos,
  quienLoHizo,
  type AvisoReserva,
  type FiltroTipo,
  type TipoAviso,
} from "@/lib/admin/actividad";

const FOCUSABLES =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/* Símbolo + texto + color, nunca solo color (`Pastilla`). Cancelar no es una
   alarma roja: es algo normal del día; ámbar para que se vea de reojo. */
const TONO_TIPO: Record<TipoAviso, { simbolo: string; clase: string }> = {
  Reservó: { simbolo: "●", clase: TONO_ESTADO.ok },
  Canceló: { simbolo: "○", clase: TONO_ESTADO.aviso },
  Cambió: { simbolo: "↻", clase: TONO_ESTADO.neutro },
};

/**
 * La actividad de reservas en un panel lateral que entra por la derecha (dic
 * 2026, decisión del usuario: «una página solo de notificaciones no es
 * necesaria»). Lo abre la campana: la de la cabecera en el móvil y la de la
 * barra lateral en escritorio. Ocupa todo el ancho en el móvil y 420 px en
 * escritorio. Se cierra con la ✕, tocando fuera o con Escape.
 *
 * - Abrirlo lee los movimientos y marca lo visto (`leerActividad`); lo que
 *   llegó desde la vez anterior lleva «Nuevo» y un filete dorado.
 * - Un solo filtro, qué pasó (decisión del usuario): quién lo hizo ya lo dice
 *   cada fila.
 * - Si llegan movimientos con el panel abierto, sale «Hay N nuevos · Ver».
 * - El nombre lleva a la ficha solo para el mostrador; al pulsarlo se cierra.
 *
 * ⚠️ Siempre montado y oculto con `visibility`, como la barra lateral: así
 * entra y sale deslizándose, y oculto no se tabula por él.
 */
export default function CajonActividad() {
  const { abierto, cerrar, panel, recargar, sinVer } = useActividad();
  const caja = useRef<HTMLDivElement>(null);
  const focoPrevio = useRef<HTMLElement | null>(null);
  const [tipo, setTipo] = useState<FiltroTipo>("Todos");

  // Escape cierra; Tab no se escapa del panel (es `aria-modal`).
  useEffect(() => {
    if (!abierto) return;
    function alPulsarTecla(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        cerrar();
        return;
      }
      if (e.key !== "Tab") return;
      const foco = caja.current?.querySelectorAll<HTMLElement>(FOCUSABLES);
      if (!foco?.length) return;
      const primero = foco[0];
      const ultimo = foco[foco.length - 1];
      if (e.shiftKey && document.activeElement === primero) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault();
        primero.focus();
      }
    }
    document.addEventListener("keydown", alPulsarTecla);
    return () => document.removeEventListener("keydown", alPulsarTecla);
  }, [abierto, cerrar]);

  // Al abrir: foco al panel y la página de detrás quieta. Al cerrar, el foco
  // vuelve a la campana.
  useEffect(() => {
    if (!abierto) return;
    focoPrevio.current = document.activeElement as HTMLElement | null;
    const overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    caja.current?.focus();
    return () => {
      document.body.style.overflow = overflowPrevio;
      focoPrevio.current?.focus();
    };
  }, [abierto]);

  const datos = panel?.datos ?? null;
  const avisos = datos?.avisos ?? [];
  const cuenta = contarPorTipo(avisos);
  const grupos = datos ? agruparPorDia(filtrarAvisos(avisos, tipo, "Todos"), datos.hoy) : [];
  const nuevos = datos ? avisos.filter((a) => esNuevo(a, datos.vistoHasta)).length : 0;
  const cargando = panel?.fase === "cargando";

  return (
    <>
      <div
        aria-hidden="true"
        onClick={cerrar}
        className={`fixed inset-0 z-50 bg-verde-900/50 transition-opacity duration-300 ${
          abierto ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />
      <div
        ref={caja}
        role="dialog"
        aria-modal="true"
        aria-labelledby="actividad-titulo"
        aria-busy={cargando}
        tabIndex={-1}
        className={`fixed inset-y-0 right-0 z-50 flex w-full flex-col bg-arena shadow-lift transition-[transform,visibility] duration-300 ease-[var(--ease-smooth)] focus:outline-none motion-reduce:transition-none sm:w-[420px] sm:border-l sm:border-beige ${
          abierto ? "visible translate-x-0" : "invisible translate-x-full"
        }`}
      >
        {/* Cabecera */}
        <div className="border-b border-beige bg-white px-4 pb-3 pt-4 sm:px-5">
          <div className="flex items-center justify-between gap-3">
            <h2 id="actividad-titulo" className="font-display text-2xl text-verde">
              Actividad
            </h2>
            <button
              type="button"
              onClick={cerrar}
              aria-label="Cerrar actividad"
              className="-mr-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-verde-300 transition-colors duration-300 hover:text-verde focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dorado"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <p className="mt-1 text-sm text-verde-700">
            {!datos ? (
              "Cargando…"
            ) : nuevos > 0 ? (
              <>
                <span className="font-bold text-verde">
                  {nuevos} {nuevos === 1 ? "movimiento nuevo" : "movimientos nuevos"}
                </span>{" "}
                desde la última vez que miraste.
              </>
            ) : (
              <>Estás al día. Reservas, cancelaciones y cambios de los últimos {datos.dias} días.</>
            )}
          </p>

          {/* `role="status"`: quien usa lector se entera de que llegó algo. */}
          <div role="status">
            {datos && sinVer > 0 && !cargando && (
              <button
                type="button"
                onClick={recargar}
                className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-dorado bg-dorado/10 px-5 text-sm font-bold text-verde transition-colors duration-300 hover:bg-dorado hover:text-verde-900"
              >
                Hay {sinVer} {sinVer === 1 ? "nuevo" : "nuevos"} · Ver
              </button>
            )}
          </div>

          {/* Qué pasó: cuatro segmentos, el recuento debajo. Cada uno mide lo
              que su palabra (con columnas iguales, «Cancelaciones» se cortaba
              en el móvil) y reparten el sobrante. Como
              pastillas sueltas no cabían ni en los 420 px de escritorio, y un
              filtro cortado parece roto. Seleccionado en verde (dic 2026, decisión del
              usuario: el dorado queda en segundo plano). */}
          {datos && avisos.length > 0 && (
            <div
              role="group"
              aria-label="Qué pasó"
              className="mt-3 flex gap-1 rounded-2xl border border-beige bg-arena/60 p-1"
            >
              {FILTROS_TIPO.map((f) => {
                const activa = f.valor === tipo;
                return (
                  <button
                    key={f.valor}
                    type="button"
                    aria-pressed={activa}
                    onClick={() => setTipo(f.valor)}
                    className={`flex min-h-[48px] flex-auto flex-col items-center justify-center rounded-xl px-2 transition-colors duration-300 ${
                      activa ? "bg-verde text-arena shadow-sm" : "text-verde-700 hover:bg-white hover:text-verde"
                    }`}
                  >
                    <span className="whitespace-nowrap text-xs font-medium">{f.etiqueta}</span>
                    <span className={`font-cifra text-sm ${activa ? "text-arena/80" : "text-verde-300"}`}>
                      {cuenta[f.valor]}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* La lista: se desplaza dentro del panel. */}
        <div className="flex-1 overflow-y-auto overscroll-contain">
          {panel?.fase === "error" && (
            <div className="m-4 rounded-2xl border border-error/30 bg-white px-4 py-3 text-sm text-error">
              {panel.error}{" "}
              <button type="button" onClick={recargar} className="font-bold underline underline-offset-4">
                Reintentar
              </button>
            </div>
          )}

          {!datos ? (
            panel?.fase !== "error" && (
              <div aria-hidden="true" className="space-y-3 p-4">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="h-20 animate-pulse rounded-2xl bg-beige/60 motion-reduce:animate-none" />
                ))}
              </div>
            )
          ) : grupos.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <p className="font-display text-2xl text-verde">
                {avisos.length === 0 ? "Todavía no hay movimientos" : "Ningún movimiento con ese filtro"}
              </p>
              <p className="mx-auto mt-2 max-w-xs text-sm text-verde-700">
                {avisos.length === 0
                  ? "Cuando alguien reserve, cancele o cambie una clase saldrá aquí, y la campana lo contará."
                  : "Prueba con otro filtro."}
              </p>
            </div>
          ) : (
            grupos.map((g) => (
              <section key={g.dia} aria-labelledby={`dia-${g.dia}`}>
                <h3
                  id={`dia-${g.dia}`}
                  className="sticky top-0 z-10 border-b border-beige bg-arena px-4 py-2 text-xs font-bold uppercase tracking-wider text-verde-700 sm:px-5"
                >
                  {g.titulo}
                </h3>
                <ul className="divide-y divide-beige/70 bg-white">
                  {g.avisos.map((a) => (
                    <FilaAviso
                      key={a.id}
                      aviso={a}
                      nuevo={esNuevo(a, datos.vistoHasta)}
                      ahora={datos.ahora}
                      verFichas={datos.verFichas}
                      alIr={cerrar}
                    />
                  ))}
                </ul>
              </section>
            ))
          )}
        </div>
      </div>
    </>
  );
}

function FilaAviso({
  aviso: a,
  nuevo,
  ahora,
  verFichas,
  alIr,
}: {
  aviso: AvisoReserva;
  nuevo: boolean;
  ahora: string;
  verFichas: boolean;
  alIr: () => void;
}) {
  const tono = TONO_TIPO[a.tipo];
  return (
    <li
      className={`relative flex flex-col gap-2 px-4 py-4 sm:px-5 ${
        nuevo ? "bg-dorado/[0.06]" : ""
      }`}
    >
      {/* Filete dorado de lo nuevo: el texto «Nuevo» va al lado, no es solo color. */}
      {nuevo && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-dorado" />}

      <div className="flex items-center justify-between gap-3">
        <Pastilla simbolo={tono.simbolo} texto={ETIQUETA_TIPO[a.tipo]} clase={tono.clase} />
        <span className="font-cifra text-xs text-verde-300">
          <time dateTime={a.creadoEn}>{cuandoPaso(a.creadoEn, ahora)}</time>
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          {verFichas ? (
            <Link
              href={`/admin/usuarios/${a.clienteId}`}
              onClick={alIr}
              className="font-bold text-verde underline-offset-4 hover:text-dorado-tinta hover:underline"
            >
              {a.cliente}
            </Link>
          ) : (
            <span className="font-bold text-verde">{a.cliente}</span>
          )}
          {nuevo && (
            <span className="rounded-full bg-dorado px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-verde-900">
              Nuevo
            </span>
          )}
        </p>

        <p className="mt-1 text-sm text-verde-700">
          <span className="font-medium text-verde">{a.clase.tipo}</span>
          {" · "}
          {a.anterior ? (
            <>
              <span className="text-verde-300 line-through decoration-verde-300/60">
                {cuandoEsLaClase(a.anterior)}
              </span>
              <span aria-hidden="true"> → </span>
              <span className="sr-only"> pasó a </span>
              <span className="font-cifra">{cuandoEsLaClase(a.clase)}</span>
            </>
          ) : (
            <span className="font-cifra">{cuandoEsLaClase(a.clase)}</span>
          )}
        </p>

        <p className="mt-1 text-xs text-verde-300">{quienLoHizo(a)}</p>
      </div>
    </li>
  );
}
