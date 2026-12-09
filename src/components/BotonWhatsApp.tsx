"use client";

import { useEffect, useState } from "react";
import IconoWhatsApp from "@/components/icons/IconoWhatsApp";
import { enlaceWhatsApp } from "@/lib/admin/whatsapp";
import { TELEFONO_ESTUDIO } from "@/lib/contacto";

const ENLACE = enlaceWhatsApp(TELEFONO_ESTUDIO, "Hola, tengo una duda sobre Reforme Studio Pilates.");

/**
 * Botón flotante de WhatsApp de la portada (dic 2026, decisión del usuario):
 * para preguntar algo sin bajar hasta el pie.
 *
 * Con la marca, no con el globo verde de WhatsApp: círculo verde de marca,
 * icono dorado y un aro dorado fino. Sin rebotes ni pulsos que llamen la
 * atención: restarían premium.
 *
 * Cuándo se ve (IntersectionObserver, sin escuchar el scroll):
 * - NO sobre el hero, que ya tiene sus botones (decisión del usuario).
 * - NO con el pie (`#contacto`) en pantalla: ahí ya está el WhatsApp de las
 *   redes, y en el móvil el botón se le pondría encima.
 * Oculto, además de transparente, va `inert`: ni se tabula ni lo lee un
 * lector de pantalla. En el servidor arranca oculto (sin salto al hidratar).
 *
 * `z-40`: el navbar (`z-50`) y el cajón del móvil (`z-[55]`/`z-[60]`) lo tapan.
 */
export default function BotonWhatsApp() {
  const [enHero, setEnHero] = useState(true);
  const [enPie, setEnPie] = useState(false);

  useEffect(() => {
    const hero = document.querySelector("[data-hero]");
    const pie = document.getElementById("contacto");
    const io = new IntersectionObserver((entradas) => {
      for (const e of entradas) {
        if (e.target === hero) setEnHero(e.isIntersecting);
        if (e.target === pie) setEnPie(e.isIntersecting);
      }
    });
    // La portada siempre tiene hero; sin él, el botón se quedaría oculto.
    if (hero) io.observe(hero);
    if (pie) io.observe(pie);
    return () => io.disconnect();
  }, []);

  if (!ENLACE) return null;
  const visible = !enHero && !enPie;

  return (
    <a
      href={ENLACE}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escríbenos por WhatsApp"
      inert={!visible}
      className={`group fixed right-5 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-40 flex size-14 items-center justify-center rounded-full bg-verde text-dorado-light shadow-lift ring-1 ring-dorado/60 transition-[opacity,transform,background-color,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-verde-900 hover:ring-dorado focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-dorado motion-reduce:transition-opacity ${
        visible ? "opacity-100 translate-y-0" : "pointer-events-none translate-y-3 opacity-0 motion-reduce:translate-y-0"
      }`}
    >
      <IconoWhatsApp className="size-7" />
      {/* Con ratón, una pista a la izquierda al pasar. Decorativa: el nombre
          accesible es el `aria-label`. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-full mr-3 hidden translate-x-1 whitespace-nowrap rounded-full bg-verde px-4 py-2 text-sm text-arena opacity-0 shadow-soft ring-1 ring-dorado/40 transition-[opacity,transform] duration-300 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 [@media(pointer:fine)]:block"
      >
        ¿Dudas? Escríbenos
      </span>
    </a>
  );
}
