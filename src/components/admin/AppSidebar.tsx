"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { numeroCampana, useActividad } from "@/context/ActividadContext";
import { useSidebar } from "@/context/SidebarContext";
import Logo from "@/components/Logo";
import HeroFX from "@/components/fx/HeroFX";
import { iniciales } from "@/lib/admin/format";
import type { UsuarioActual } from "@/lib/admin/types";
import { ACTIVIDAD, esSeccionActiva, inicioDe, seccionesDe } from "./secciones";

/**
 * ⚠️ **Quién ha entrado va aquí, encima de las secciones, no en la cabecera**
 * (decisión del usuario, oct 2026). Antes era una pastilla dorada con
 * desplegable en la esquina de la topbar, junto a una campana de avisos que
 * se quitó: dos de sus tres avisos eran de ejemplo. La campana volvió en nov
 * 2026, aquí debajo de la cuenta, con la actividad de reservas.
 *
 * Cambiar la contraseña y cerrar sesión NO están aquí: viven en
 * Configuración → Mi perfil, que tiene cada rol. Pulsar el nombre lleva ahí.
 */
export default function AppSidebar({ usuario }: { usuario: UsuarioActual }) {
  const { isExpanded, isMobileOpen, closeMobileSidebar } = useSidebar();
  const pathname = usePathname();
  const { sinVer, abierto: enActividad, abrir: abrirActividad } = useActividad();

  const handleNavigation = () => {
    if (isMobileOpen) {
      closeMobileSidebar();
    }
  };

  return (
    <>
      {/* Fondo oscurecido, solo en móvil, donde la navegación entra por encima
          del contenido. En escritorio ocupa su propia columna y no tapa nada. */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-verde-900/50 lg:hidden"
          onClick={closeMobileSidebar}
          aria-hidden="true"
        />
      )}

      {/* ⚠️ En escritorio la barra se **oculta entera** al plegarla, en vez de
          encogerse a una tira de iconos. Una tira de iconos obliga a adivinar
          qué es cada sección (o a añadir tooltips, que en táctil no existen);
          esconderla del todo no pide adivinar nada y devuelve los 256px al
          contenido, que es de lo que se trataba. El botón del header la trae de
          vuelta.

          `lg:sticky` con alto de viewport propio: como hijo flex, sin alto
          explícito el `stretch` la haría tan alta como toda la página y
          `sticky` no tendría recorrido por el que pegarse. */}
      {/* ⚠️ Oculta con `visibility`, no solo con `translate` ni con `inert`.
          `visibility: hidden` saca del orden de tabulación por sí sola —sin
          ella se tabula por una navegación que no está en pantalla— y, a
          diferencia de `inert`, **entiende de breakpoints**: la barra puede
          estar cerrada en móvil y abierta en escritorio a la vez, y eso no se
          puede expresar con una prop de JavaScript sin medir el viewport. */}
      <aside
        /* `top-0` y alto completo: antes arrancaba en `top-16` porque encima
           había una franja de cabecera propia. Esa franja se retiró —la
           cabecera es ahora `AdminTopbar`, una sola—, así que el cajón móvil
           cubre la pantalla entera. */
        /* ⚠️ **Verde de marca con las motas doradas detrás**, no blanca. La
           navegación es la única superficie del panel que está siempre en
           pantalla, así que es donde el verde se ve todo el rato sin robarle
           contraste a las tarjetas de datos, que se quedan blancas.

           `isolate` + el canvas a `-z-10` lo dejan DETRÁS del contenido sin
           envolver a los hijos: envolverlos rompería el `flex-col` y el
           `flex-1` del `<nav>`. Es el mismo montaje que usa `Card` con `fx`.
           `overflow-hidden` recorta el canvas al borde de la columna. */
        className={`fixed left-0 top-0 z-40 isolate flex h-[100svh] w-64 flex-col overflow-hidden border-r border-verde-700 bg-verde transition-[transform,visibility] duration-300 lg:translate-x-0 lg:transition-[width,visibility] ${
          isMobileOpen ? "visible translate-x-0" : "invisible -translate-x-full"
        } ${
          isExpanded
            ? "lg:visible lg:sticky lg:w-64"
            : "lg:invisible lg:w-0 lg:overflow-hidden lg:border-0"
        }`}
      >
        {/* ⚠️ `goteo={false}`: en el panel casi todo clic va a un control, y una
            onda decorativa encima confunde sobre si la acción se registró. Aquí
            además el clic suele ser un enlace que cambia de página. Se apaga
            solo con `prefers-reduced-motion` y es `pointer-events-none`, así que
            nunca se come una pulsación de la navegación. */}
        <HeroFX className="-z-10" goteo={false} />
        {/* Logo area (solo móvil) */}
        {/* El logo se ve también en móvil: ahora el cajón cubre la pantalla
            entera, y sin él la navegación no diría de qué producto es. */}
        <div className="flex items-center justify-between gap-3 border-b border-verde-700/70 px-6 py-4">
          {/* El isotipo y el texto van con `currentColor`, así que basta con
              teñir el contenedor: `text-arena` es el par documentado sobre el
              verde de marca. */}
          <Logo
            size={30}
            layout="horizontal"
            href={inicioDe(usuario.rol)}
            className="text-arena"
          />

          {/* ⚠️ Cierre explícito, solo en móvil. Con el cajón abierto, el
              scrim (z-30) queda por encima de la cabecera, así que el botón
              que lo abrió NO se puede volver a pulsar: sin esta ✕ la única
              salida sería adivinar que hay que tocar la zona oscurecida. */}
          <button
            type="button"
            onClick={closeMobileSidebar}
            aria-label="Cerrar navegación"
            className="-mr-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-beige/70 transition-colors duration-300 hover:text-arena focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dorado lg:hidden"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Quién ha entrado. El círculo de iniciales es el mismo lenguaje que
            el avatar de las filas de Usuarios. Es un enlace a su perfil. */}
        <Link
          href="/admin/configuracion"
          onClick={handleNavigation}
          aria-label={`Mi perfil: ${usuario.nombre}, ${usuario.rol}`}
          className="flex items-center gap-3 border-b border-verde-700/70 px-6 py-4 transition-colors hover:bg-verde-700/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-dorado"
        >
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-dorado/20 font-display text-base text-dorado-light"
          >
            {iniciales(usuario.nombre)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-arena" title={usuario.nombre}>
              {usuario.nombre}
            </p>
            <p className="mt-0.5 truncate text-xs text-dorado-light">{usuario.rol}</p>
          </div>
        </Link>

        {/* La campana: movimientos de reservas que no ha visto (nov 2026,
            decisión del usuario). Justo bajo la cuenta y fuera de la lista de
            secciones: no es un módulo de trabajo sino lo que avisa de que ha
            pasado algo. Mismo par de colores que una sección activa.
            Solo en escritorio (dic 2026): en el móvil está en la esquina de
            la cabecera (`AdminTopbar`). */}
        <div className="hidden border-b border-verde-700/70 px-4 py-3 lg:block">
          {/* Abre el panel de Actividad (`CajonActividad`), no una página. */}
          <button
            type="button"
            onClick={abrirActividad}
            aria-haspopup="dialog"
            aria-expanded={enActividad}
            aria-label={sinVer > 0 ? `Actividad de reservas: ${sinVer} sin ver` : "Actividad de reservas"}
            className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left text-sm font-medium transition-all ${
              enActividad
                ? "bg-arena text-verde shadow-sm"
                : "text-beige hover:bg-verde-700/70 hover:text-arena active:bg-verde-700"
            }`}
          >
            <ACTIVIDAD.icono />
            <span>Actividad</span>
            {/* El número va también en el `aria-label`: aquí es solo vista. */}
            {sinVer > 0 && (
              <span
                aria-hidden="true"
                className={`font-cifra ml-auto inline-flex min-w-6 items-center justify-center rounded-full px-1.5 py-0.5 text-xs font-bold ${
                  enActividad ? "bg-verde-900 text-arena" : "bg-dorado text-verde-900"
                }`}
              >
                {numeroCampana(sinVer)}
              </span>
            )}
          </button>
        </div>

        {/* Navegación */}
        <nav aria-label="Secciones del panel" className="flex-1 overflow-y-auto px-4 py-6">
          <div className="space-y-1.5">
            {seccionesDe(usuario.rol).map((seccion) => {
              const activa = esSeccionActiva(seccion.href, pathname);
              return (
                <Link
                  key={seccion.href}
                  href={seccion.href}
                  onClick={handleNavigation}
                  /* La sección activa en ARENA sobre el verde de la lateral
                     (dic 2026, decisión del usuario: el dorado, en segundo
                     plano). Sobre fondo claro, lo seleccionado es verde; aquí
                     el fondo ya es verde, así que se invierte. */
                  className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-all ${
                    activa
                      ? "bg-arena text-verde shadow-sm"
                      : "text-beige hover:bg-verde-700/70 hover:text-arena active:bg-verde-700"
                  }`}
                  aria-current={activa ? "page" : undefined}
                >
                  <seccion.icono />
                  <span>{seccion.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>

        {/* Footer */}
        <div className="border-t border-verde-700/70 p-4">
          <Link
            href="/"
            onClick={handleNavigation}
            className="flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm text-beige/80 transition-colors hover:bg-verde-700/70 hover:text-arena"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Ver web pública
          </Link>
        </div>
      </aside>
    </>
  );
}
