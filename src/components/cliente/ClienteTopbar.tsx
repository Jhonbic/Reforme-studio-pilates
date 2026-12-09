"use client";

import { usePathname } from "next/navigation";
import { seccionClienteActual } from "./seccionesCliente";

/**
 * Cabecera del área de cliente, SOLO en escritorio: sobre arena, la sección en
 * la que está. El título sale de la ruta (`seccionesCliente.tsx`), así que
 * menú y título no se pueden contradecir.
 *
 * ⚠️ En el móvil no hay cabecera (dic 2026, decisión del usuario): se navega
 * con la barra inferior (`BarraCliente`). Antes era una barra verde con ☰ que
 * abría la lateral como cajón.
 *
 * El título va en un `<p>`, no en un `<h1>`: cada página ya tiene el suyo
 * («Hola, Mateo», «Elige tu plan»…), y dos `<h1>` se anunciarían dos veces.
 */
export default function ClienteTopbar() {
  const pathname = usePathname();
  const seccion = seccionClienteActual(pathname);

  return (
    <div className="sticky top-0 z-30 hidden border-b border-beige/70 bg-arena/85 backdrop-blur lg:block">
      <div className="mx-auto w-full max-w-5xl px-6 py-5">
        <p className="eyebrow text-dorado-tinta">Mi cuenta</p>
        <p className="mt-1.5 truncate font-display text-3xl text-verde">{seccion.label}</p>
      </div>
    </div>
  );
}
