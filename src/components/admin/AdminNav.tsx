"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { SECCIONES, esSeccionActiva } from "./secciones";

/**
 * Navegación del panel. En escritorio vive en la barra lateral; en móvil es una
 * fila de pastillas con scroll horizontal — un cajón desplegable sería un clic
 * de más para cinco secciones. Ese es más o menos el techo: si algún día son
 * ocho, el raíl deja de leerse y toca replantear el móvil.
 */
export default function AdminNav({
  variante,
}: {
  variante: "lateral" | "movil";
}) {
  const pathname = usePathname();
  const esActiva = (href: string) => esSeccionActiva(href, pathname);

  if (variante === "movil") {
    return (
      <nav aria-label="Secciones del panel">
        <ul className="relative flex gap-2 overflow-x-auto px-4 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {SECCIONES.map((s) => {
            const activa = esActiva(s.href);
            return (
              <li key={s.href} className="shrink-0">
                <Link
                  href={s.href}
                  aria-current={activa ? "page" : undefined}
                  className={`flex items-center gap-2 rounded-full px-4 py-2.5 text-sm transition-colors ${
                    activa
                      ? "bg-dorado text-verde-900"
                      : "bg-verde-700/60 text-beige"
                  }`}
                >
                  <s.icono />
                  {s.label}
                  <Pendiente />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }

  return (
    <nav aria-label="Secciones del panel">
      <ul className="space-y-1.5">
        {SECCIONES.map((s) => {
          const activa = esActiva(s.href);
          return (
            <li key={s.href}>
              <Link
                href={s.href}
                aria-current={activa ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition-all duration-300 ${
                  activa
                    ? "bg-dorado text-verde-900"
                    : "text-beige hover:bg-verde-700/70 hover:text-arena"
                }`}
              >
                <s.icono />
                {s.label}
                <Pendiente className="ml-auto" />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * Punto que late en la sección pulsada mientras llega la página: respuesta
 * INMEDIATA al clic aunque la ruta no estuviera precargada (la pantalla de
 * carga del `loading.tsx` sale justo después). Siempre ocupa su sitio y solo
 * cambia de opacidad: si apareciera y desapareciera, movería el texto.
 */
export function Pendiente({ className = "" }: { className?: string }) {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden="true"
      className={`h-1.5 w-1.5 shrink-0 rounded-full bg-current transition-opacity duration-200 ${
        pending ? "opacity-100 motion-safe:animate-pulse" : "opacity-0"
      } ${className}`}
    />
  );
}
