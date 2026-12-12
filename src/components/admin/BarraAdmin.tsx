"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Modal from "./Modal";
import { Pendiente } from "./AdminNav";
import { EN_BARRA, esSeccionActiva, seccionesDe } from "./secciones";
import { iniciales } from "@/lib/admin/format";
import type { UsuarioActual } from "@/lib/admin/types";

/** Celda de la barra: icono + texto, la activa en cápsula verde. */
const CELDA =
  "relative flex min-h-[60px] w-full flex-col items-center justify-center gap-1 rounded-full px-1 transition-colors duration-300 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-dorado [&_svg]:size-6";

function IconoMas() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className="h-5 w-5 shrink-0"
    >
      <circle cx="5" cy="12" r="1.8" />
      <circle cx="12" cy="12" r="1.8" />
      <circle cx="19" cy="12" r="1.8" />
    </svg>
  );
}

/**
 * Navegación del panel de ADMINISTRACIÓN en el móvil (dic 2026, decisión del
 * usuario): la misma píldora clara fija abajo que el área de cliente
 * (`BarraCliente`), con lo del día a día a un toque (Inicio · Usuarios ·
 * Clases · Finanzas) y «Más» para el resto. Sustituye al ☰ y al cajón, que
 * pedían dos toques para cambiar de sección.
 *
 * Solo para Administración: Recepción e Instructora siguen con el cajón. El
 * layout decide si se pinta.
 *
 * «Más» abre una hoja (`Modal`, que en el móvil sale desde abajo) con las
 * secciones que no caben, la cuenta y la web pública. Se pinta en verde
 * cuando la página es una de ellas: si no, ninguna celda diría dónde estás.
 *
 * `z-40`: los diálogos (`z-50`) la tapan. El `<main>` reserva su alto abajo.
 */
export default function BarraAdmin({ usuario }: { usuario: UsuarioActual }) {
  const pathname = usePathname();
  const [masAbierto, setMasAbierto] = useState(false);

  const secciones = seccionesDe(usuario.rol);
  const fijas = secciones.filter((s) => EN_BARRA.includes(s.href));
  const resto = secciones.filter((s) => !EN_BARRA.includes(s.href));
  const enResto = resto.some((s) => esSeccionActiva(s.href, pathname));

  return (
    <>
      <nav
        aria-label="Secciones del panel"
        className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 rounded-full border border-beige bg-white/95 shadow-lift backdrop-blur lg:hidden"
      >
        <ul className="grid grid-cols-5 gap-1 p-1.5">
          {fijas.map((s) => {
            const activa = esSeccionActiva(s.href, pathname);
            return (
              <li key={s.href}>
                <Link
                  href={s.href}
                  aria-current={activa ? "page" : undefined}
                  className={`${CELDA} ${activa ? "bg-verde text-arena" : "text-verde-300 active:bg-arena"}`}
                >
                  <s.icono />
                  <span className={`text-[11px] leading-none ${activa ? "font-bold" : "font-medium"}`}>
                    {s.corto ?? s.label}
                  </span>
                  {/* Si la ruta tarda, un punto en la pulsada. */}
                  <Pendiente className="absolute top-2 right-1/2 translate-x-4" />
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => setMasAbierto(true)}
              aria-haspopup="dialog"
              aria-expanded={masAbierto}
              aria-current={enResto ? "page" : undefined}
              className={`${CELDA} ${enResto ? "bg-verde text-arena" : "text-verde-300 active:bg-arena"}`}
            >
              <IconoMas />
              <span className={`text-[11px] leading-none ${enResto ? "font-bold" : "font-medium"}`}>
                Más
              </span>
            </button>
          </li>
        </ul>
      </nav>

      <Modal abierto={masAbierto} onCerrar={() => setMasAbierto(false)} titulo="Más secciones" tamano="sm">
        {/* La cuenta arriba, como en la lateral: lleva a Mi perfil. */}
        <Link
          href="/admin/configuracion"
          onClick={() => setMasAbierto(false)}
          className="flex items-center gap-3 rounded-2xl border border-beige px-4 py-3 transition-colors hover:border-dorado focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dorado"
        >
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-verde font-display text-base text-arena"
          >
            {iniciales(usuario.nombre)}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold text-verde">{usuario.nombre}</span>
            <span className="mt-0.5 block text-xs text-verde-300">{usuario.rol} · Mi perfil</span>
          </span>
        </Link>

        <ul className="mt-4 space-y-1.5">
          {resto.map((s) => {
            const activa = esSeccionActiva(s.href, pathname);
            return (
              <li key={s.href}>
                <Link
                  href={s.href}
                  onClick={() => setMasAbierto(false)}
                  aria-current={activa ? "page" : undefined}
                  className={`flex min-h-[48px] items-center gap-3 rounded-xl px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dorado ${
                    activa ? "bg-verde text-arena" : "text-verde hover:bg-arena"
                  }`}
                >
                  <s.icono />
                  <span>{s.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="mt-4 border-t border-beige pt-3">
          <Link
            href="/"
            className="flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm text-verde-300 transition-colors hover:bg-arena hover:text-verde"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Ver web pública
          </Link>
        </div>
      </Modal>
    </>
  );
}
