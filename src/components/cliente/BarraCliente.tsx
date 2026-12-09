"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Pendiente } from "@/components/admin/AdminNav";
import { SECCIONES_CLIENTE, esActivaCliente } from "./seccionesCliente";

/**
 * Navegación del área de cliente en el MÓVIL (dic 2026, decisión del usuario):
 * una píldora fija abajo, con las cuatro secciones a un toque del
 * pulgar. Sustituye a la cabecera con ☰ y al cajón lateral, que pedían dos
 * toques para cambiar de sección. En escritorio sigue la barra lateral.
 *
 * Píldora CLARA (decisión del usuario: «más bien fondo claro»): blanca, borde
 * beige y sombra suave, como las tarjetas del área de cliente. La sección
 * activa va en una cápsula verde de marca con icono y texto en arena (el par
 * de los botones verdes); las demás, en verde apagado.
 *
 * `z-40`: los diálogos y la hoja de una clase (`Modal`, `z-50`) la tapan. El
 * `<main>` del layout reserva su alto abajo para que no tape el final de la
 * página, y los avisos suben por encima (`ToastProvider` con `sobreBarra`).
 */
export default function BarraCliente() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Secciones de mi cuenta"
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 rounded-full border border-beige bg-white/95 shadow-lift backdrop-blur lg:hidden"
    >
      <ul className="grid grid-cols-4 gap-1 p-1.5">
        {SECCIONES_CLIENTE.map((s) => {
          const activa = esActivaCliente(s.href, pathname);
          return (
            <li key={s.href}>
              <Link
                href={s.href}
                aria-current={activa ? "page" : undefined}
                className={`relative flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-full px-1 transition-colors duration-300 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-dorado [&_svg]:size-6 ${
                  activa ? "bg-verde text-arena" : "text-verde-300 active:bg-arena"
                }`}
              >
                <s.icono />
                <span className={`text-[11px] leading-none ${activa ? "font-bold" : "font-medium"}`}>
                  {s.corto ?? s.label}
                </span>
                {/* Si la ruta tarda, un punto en la pulsada: si no, el toque
                    parecería no hacer nada. */}
                <Pendiente className="absolute top-2 right-1/2 translate-x-4" />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
