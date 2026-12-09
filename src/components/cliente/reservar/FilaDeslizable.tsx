"use client";

import { useEffect, useRef, useState, type MouseEvent, type PointerEvent, type ReactNode } from "react";

/** Píxeles que tiene que moverse el ratón para que sea arrastre y no clic. */
const UMBRAL_ARRASTRE = 6;

const FLECHA =
  "inline-flex size-10 items-center justify-center rounded-full border border-beige bg-white text-verde transition-colors duration-300 hover:border-dorado disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-beige";

/**
 * Una fila que se desliza de lado («Tus reservas», la tira de días). Con el
 * dedo se arrastra; con RATÓN no había forma (sin barra de desplazamiento),
 * así que con `pointer: fine` salen flechas ‹ › en la línea del título, a la
 * derecha (dic 2026, «no me deja navegar»), y además se ARRASTRA con el ratón
 * como con el dedo (táctil y trackpad ya son nativos). Un arrastre no abre la
 * ficha sobre la que se suelta. Encima de las fichas tapaban la
 * hora. Al llegar a un extremo se apagan en vez de desaparecer: así no se
 * mueve nada.
 *
 * La pista va a sangre en el móvil y el `scroll-padding` es igual que el
 * relleno: si no, el ajuste (`snap`) pegaba la primera ficha al borde de la
 * pantalla y se veía cortada. `data-lenis-prevent-horizontal`: el gesto
 * lateral es de la fila, no del scroll suave de la página.
 */
export default function FilaDeslizable({
  titulo,
  entre,
  children,
  centrar,
  snap = false,
}: {
  /** El título de la fila (su `<h2>`), a la izquierda de las flechas. */
  titulo: ReactNode;
  /** Algo entre el título y la pista (las pestañas de modalidad). */
  entre?: ReactNode;
  children: ReactNode;
  /** Cada vez que cambia, la pista deja centrada la ficha con
   *  `aria-pressed="true"` (la tira de días, al elegir un día). */
  centrar?: string;
  snap?: boolean;
}) {
  const pista = useRef<HTMLDivElement>(null);
  const primera = useRef(true);
  const [izq, setIzq] = useState(false);
  const [der, setDer] = useState(false);
  const arrastre = useRef<{ x: number; scroll: number; movio: boolean } | null>(null);
  const anularClic = useRef(false);

  useEffect(() => {
    const el = pista.current;
    if (!el) return;
    const medir = () => {
      setIzq(el.scrollLeft > 4);
      setDer(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    };
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    el.addEventListener("scroll", medir, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", medir);
    };
  }, [pista]);

  useEffect(() => {
    if (centrar === undefined) return;
    const cont = pista.current;
    const el = cont?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!cont || !el) return;
    // La primera vez, sin animación: la página acaba de abrir.
    const quieto = primera.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    primera.current = false;
    cont.scrollTo({
      left: el.offsetLeft - cont.clientWidth / 2 + el.clientWidth / 2,
      behavior: quieto ? "auto" : "smooth",
    });
  }, [centrar]);

  function alPresionar(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse" || e.button !== 0 || !pista.current) return;
    arrastre.current = { x: e.clientX, scroll: pista.current.scrollLeft, movio: false };
  }

  function alMover(e: PointerEvent<HTMLDivElement>) {
    const a = arrastre.current;
    const el = pista.current;
    if (!a || !el) return;
    const dx = e.clientX - a.x;
    if (!a.movio && Math.abs(dx) < UMBRAL_ARRASTRE) return;
    if (!a.movio) {
      a.movio = true;
      // Sin imán mientras se arrastra: si no, salta de ficha en ficha.
      el.style.scrollSnapType = "none";
      el.setPointerCapture(e.pointerId);
    }
    el.scrollLeft = a.scroll - dx;
  }

  function alSoltar(e: PointerEvent<HTMLDivElement>) {
    const a = arrastre.current;
    const el = pista.current;
    arrastre.current = null;
    if (!a?.movio || !el) return;
    if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    anularClic.current = true;
    // Vuelve el imán: se asienta en la ficha más cercana.
    el.style.scrollSnapType = "";
  }

  /** Fase de captura: un arrastre no llega como clic a la ficha de debajo. */
  function alClicar(e: MouseEvent<HTMLDivElement>) {
    if (!anularClic.current) return;
    anularClic.current = false;
    e.preventDefault();
    e.stopPropagation();
  }

  function mover(sentido: 1 | -1) {
    const el = pista.current;
    if (!el) return;
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({
      left: sentido * el.clientWidth * 0.8,
      behavior: quieto ? "auto" : "smooth",
    });
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        {titulo}
        {/* `aria-hidden` + sin tabulación: con teclado la fila ya se recorre
            con Tab (cada ficha es un botón y el navegador la desplaza). */}
        {(izq || der) && (
          <div aria-hidden="true" className="hidden shrink-0 gap-1.5 [@media(pointer:fine)]:flex">
            <button type="button" tabIndex={-1} disabled={!izq} onClick={() => mover(-1)} className={FLECHA}>
              ‹
            </button>
            <button type="button" tabIndex={-1} disabled={!der} onClick={() => mover(1)} className={FLECHA}>
              ›
            </button>
          </div>
        )}
      </div>
      {entre}
      <div
        ref={pista}
        data-lenis-prevent-horizontal
        onPointerDown={alPresionar}
        onPointerMove={alMover}
        onPointerUp={alSoltar}
        onPointerCancel={alSoltar}
        onClickCapture={alClicar}
        className={`sin-barra select-none [@media(pointer:fine)]:cursor-grab [@media(pointer:fine)]:active:cursor-grabbing mt-2 -mx-4 overflow-x-auto scroll-px-4 px-4 py-1 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:-mx-1 lg:scroll-px-1 lg:px-1 ${
          snap ? "snap-x" : ""
        }`}
      >
        {children}
      </div>
    </div>
  );
}
