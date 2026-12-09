"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "@/components/Logo";
import HeroFX from "@/components/fx/HeroFX";
import { useSidebar } from "@/context/SidebarContext";
import { iniciales } from "@/lib/admin/format";
import { cerrarSesion } from "@/lib/auth/acciones";
import { SECCIONES_CLIENTE, esActivaCliente } from "./seccionesCliente";

/**
 * Barra lateral del área de cliente, la MISMA que la del panel (`AppSidebar`;
 * decisión del usuario, oct 2026): verde de marca con las motas, quién ha
 * entrado arriba y las secciones.
 *
 * ⚠️ SOLO en escritorio (dic 2026): en el móvil se navega con la barra
 * inferior (`BarraCliente`), y «Cerrar sesión» está en Mi perfil.
 *
 * Los detalles del montaje (visibility para sacarla del tabulador, alto de
 * viewport para el `sticky`, `isolate` + canvas a `-z-10`) están explicados en
 * `AppSidebar`: aquí son los mismos.
 *
 * «Cerrar sesión» va al pie (y también al final de Mi perfil, que es donde
 * lo encuentra quien entra desde el móvil).
 */
export default function ClienteSidebar({ nombre, detalle }: { nombre: string; detalle: string }) {
  const { isExpanded } = useSidebar();
  const pathname = usePathname();

  return (
    <aside
      className={`top-0 isolate hidden h-[100svh] flex-col overflow-hidden border-r border-verde-700 bg-verde transition-[width,visibility] duration-300 lg:flex ${
        isExpanded ? "visible sticky w-64" : "invisible w-0 border-0"
      }`}
    >
      <HeroFX className="-z-10" goteo={false} />

      <div className="flex items-center justify-between gap-3 border-b border-verde-700/70 px-6 py-4">
        <Logo size={30} layout="horizontal" href="/mi-cuenta" className="text-arena" />
      </div>

      {/* Quién ha entrado y su plan. Enlace a «Mi cuenta», como en el panel. */}
      <Link
        href="/mi-cuenta/configuracion"
        aria-label={`Mi perfil: ${nombre}, ${detalle}`}
        className="flex items-center gap-3 border-b border-verde-700/70 px-6 py-4 transition-colors hover:bg-verde-700/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-dorado"
      >
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-dorado/20 font-display text-base text-dorado-light"
        >
          {iniciales(nombre)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-arena" title={nombre}>
            {nombre}
          </p>
          <p className="mt-0.5 truncate text-xs text-dorado-light">{detalle}</p>
        </div>
      </Link>

      <nav aria-label="Secciones de mi cuenta" className="flex-1 overflow-y-auto px-4 py-6">
        <div className="space-y-1.5">
          {SECCIONES_CLIENTE.filter((s) => !s.pie).map((s) => {
            const activa = esActivaCliente(s.href, pathname);
            return (
              <Link
                key={s.href}
                href={s.href}
                        aria-current={activa ? "page" : undefined}
                className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-all ${
                  activa
                    ? "bg-dorado text-verde-900 shadow-sm"
                    : "text-beige hover:bg-verde-700/70 hover:text-arena active:bg-verde-700"
                }`}
              >
                <s.icono />
                <span>{s.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      <div className="space-y-1 border-t border-verde-700/70 p-4">
        {/* «Mi perfil» al pie, donde estaba «Ver la web» (decisión del
            usuario, nov 2026): se mira de vez en cuando, no a diario. */}
        {SECCIONES_CLIENTE.filter((s) => s.pie).map((s) => {
          const activa = esActivaCliente(s.href, pathname);
          return (
            <Link
              key={s.href}
              href={s.href}
                    aria-current={activa ? "page" : undefined}
              className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm transition-colors ${
                activa ? "bg-dorado font-medium text-verde-900" : "text-beige/80 hover:bg-verde-700/70 hover:text-arena"
              }`}
            >
              <span className="[&>svg]:h-4 [&>svg]:w-4">
                <s.icono />
              </span>
              {s.label}
            </Link>
          );
        })}
        {/* `<form>` con server action y no un enlace: un GET que cierra sesión
            lo dispararía cualquier precarga de enlaces. */}
        <form action={cerrarSesion}>
          <button
            type="submit"
            className="flex w-full items-center gap-2 rounded-lg px-4 py-2.5 text-left text-sm text-beige/80 transition-colors hover:bg-verde-700/70 hover:text-arena"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17l5-5-5-5M20 12H9M12 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7" />
            </svg>
            Cerrar sesión
          </button>
        </form>
      </div>
    </aside>
  );
}
