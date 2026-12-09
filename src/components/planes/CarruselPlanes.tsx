"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
} from "react";
import PestanasModalidad from "@/components/cliente/planes/PestanasModalidad";
import TarjetaPlanCliente, { type PlanParaTarjeta } from "@/components/cliente/planes/TarjetaPlanCliente";
import { moneda } from "@/lib/admin/format";
import type { ModalidadPlan } from "@/lib/admin/types";
import { MODALIDADES } from "@/lib/cliente/planes";

/**
 * Los planes en la PORTADA (dic 2026, decisión del usuario): pestañas
 * Mat · Reformer · Fusión y, en cada una, las tarjetas en un carrusel.
 *
 * - Móvil: se pasan con el dedo, una a la vez, con la siguiente asomando.
 * - Escritorio: flechas ‹ ›, arrastre con el ratón y trackpad. Si caben
 *   todas (tres en `lg`), no hay flechas ni puntos: no hay nada que mover.
 * - Puntos debajo con la posición; también navegan.
 * - Avanza SOLO cada 5 s (decisión del usuario) y al final vuelve a la
 *   primera, con un deslizamiento suave propio (`deslizar`). Ver
 *   `AVANCE_MS` y el efecto de la pista para cuándo se para.
 *
 * El destacado va primero en el DOM (no con `order`): así los puntos y las
 * flechas cuentan en el mismo orden que se ve.
 *
 * El área de cliente (`/mi-cuenta/planes`, dic 2026, decisión del usuario:
 * «bajar y bajar» con una tarjeta por media pantalla) lo usa con
 * `automatico={false}` (quien está eligiendo no quiere que se le mueva) y
 * `comparar`: debajo, en vez de los puntos, la lista «Compara los planes de
 * Fusión», que dice dónde estás y lleva a cada tarjeta.
 */
export default function CarruselPlanes({
  planes,
  inicial,
  automatico = true,
  comparar = false,
  sangre = "-mx-6 scroll-px-6 px-6",
}: {
  planes: PlanParaTarjeta[];
  inicial: ModalidadPlan;
  /** Avanza solo cada 5 s (la portada). */
  automatico?: boolean;
  /** Lista para comparar en lugar de los puntos (el área de cliente). */
  comparar?: boolean;
  /** Cuánto sale la pista hasta el borde de la pantalla: el relleno del
   *  contenedor en cada tamaño (debajo de `lg`). */
  sangre?: string;
}) {
  const modalidades = MODALIDADES.filter((m) => planes.some((p) => p.modalidad === m));
  const [activa, setActiva] = useState<ModalidadPlan>(modalidades.includes(inicial) ? inicial : modalidades[0]);

  /* Hacia dónde se fue: el panel nuevo entra desde ese lado (`cambio-pestana`).
     0 al abrir, para que la primera vez no se mueva nada. */
  const [lado, setLado] = useState(0);

  if (modalidades.length === 0) return null;

  function cambiar(m: ModalidadPlan) {
    if (m === activa) return;
    setLado(modalidades.indexOf(m) > modalidades.indexOf(activa) ? 1 : -1);
    setActiva(m);
  }

  return (
    <div className="space-y-8">
      <PestanasModalidad modalidades={modalidades} planes={planes} activa={activa} onCambiar={cambiar} />

      {modalidades.map((m) => (
        <div
          key={m}
          role="tabpanel"
          id={`panel-${m}`}
          aria-labelledby={`pestana-${m}`}
          hidden={m !== activa}
          className={lado === 0 ? undefined : "cambio-pestana"}
          style={{ "--desde": `${lado * 24}px` } as CSSProperties}
        >
          <Pista
            modalidad={m}
            automatico={automatico}
            comparar={comparar}
            sangre={sangre}
            planes={planes.filter((p) => p.modalidad === m).sort((a, b) => Number(b.destacado) - Number(a.destacado))}
          />
        </div>
      ))}
    </div>
  );
}

/** Lo que tarda en deslizarse de una tarjeta a otra. */
const DESLIZAR_MS = 900;

/** Arranca y frena despacio: el `smooth` del navegador es corto y brusco. */
const suavizar = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Píxeles que tiene que moverse el ratón para que sea arrastre y no clic. */
const UMBRAL_ARRASTRE = 6;

/** Cada cuánto avanza solo, y cuánto espera tras tocarlo para seguir. */
const AVANCE_MS = 5000;

function Pista({
  modalidad,
  planes,
  automatico: avanzaSolo,
  comparar,
  sangre,
}: {
  modalidad: ModalidadPlan;
  planes: PlanParaTarjeta[];
  automatico: boolean;
  comparar: boolean;
  sangre: string;
}) {
  const pista = useRef<HTMLDivElement>(null);
  // `indice` es el punto encendido; `izquierda`, la tarjeta pegada al borde
  // izquierdo, desde la que cuentan las flechas. Difieren al final de la
  // pista: con dos a la vista, la última no llega nunca a la izquierda.
  const [indice, setIndice] = useState(0);
  const [izquierda, setIzquierda] = useState(0);
  const [bordes, setBordes] = useState({ atras: false, adelante: false });
  // El deslizamiento en curso, para cortarlo si alguien toca la pista.
  const animacion = useRef<number | null>(null);
  // Lo que lee el avance automático sin reiniciar su temporizador.
  const estado = useRef({
    izquierda: 0,
    adelante: false,
    ultimoToque: 0,
    encima: false,
    foco: false,
    enPantalla: false,
  });
  // Arrastre con ratón: dónde empezó y si ya pasó el umbral.
  const arrastre = useRef<{ x: number; scroll: number; movio: boolean } | null>(null);
  const anularClic = useRef(false);

  /** Posición de cada tarjeta dentro de la pista, desde la primera. */
  const posiciones = useCallback((): number[] => {
    const el = pista.current;
    if (!el) return [];
    const hijos = Array.from(el.children) as HTMLElement[];
    const base = hijos[0]?.offsetLeft ?? 0;
    return hijos.map((h) => h.offsetLeft - base);
  }, []);

  /** Lee de la pista en qué tarjeta va y si se puede ir a cada lado. */
  const medir = useCallback(() => {
    const el = pista.current;
    if (!el) return;
    const pos = posiciones();
    let cercana = 0;
    pos.forEach((p, i) => {
      if (Math.abs(p - el.scrollLeft) < Math.abs(pos[cercana] - el.scrollLeft)) cercana = i;
    });
    setIzquierda(cercana);
    estado.current.izquierda = cercana;
    estado.current.adelante = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    // Al final de la pista la última puede no llegar al borde izquierdo.
    setIndice(el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 ? pos.length - 1 : cercana);
    setBordes({ atras: el.scrollLeft > 4, adelante: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
  }, [posiciones]);

  // Al cambiar de tamaño (también al mostrarse su pestaña, que pasa de 0 al ancho real).
  useEffect(() => {
    const el = pista.current;
    if (!el) return;
    const ro = new ResizeObserver(() => medir());
    ro.observe(el);
    return () => ro.disconnect();
  }, [medir]);

  const cortarDeslizamiento = useCallback(() => {
    if (animacion.current !== null) cancelAnimationFrame(animacion.current);
    animacion.current = null;
    if (pista.current) pista.current.style.scrollSnapType = "";
  }, []);

  /**
   * Lleva la pista a la tarjeta `i` con un deslizamiento propio (rAF), no con
   * `scrollTo({ behavior: "smooth" })`, que dura lo que decide el navegador.
   * Sin imán mientras dura: si no, el `scroll-snap` tira de la pista a mitad
   * de camino. Con `prefers-reduced-motion`, salto directo.
   */
  const irA = useCallback(
    (i: number) => {
      const el = pista.current;
      const pos = posiciones();
      if (!el || pos.length === 0) return;
      cortarDeslizamiento();
      const max = el.scrollWidth - el.clientWidth;
      const hasta = Math.min(pos[Math.max(0, Math.min(i, pos.length - 1))], max);
      const desde = el.scrollLeft;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || Math.abs(hasta - desde) < 2) {
        el.scrollLeft = hasta;
        return;
      }
      el.style.scrollSnapType = "none";
      const inicio = performance.now();
      const paso = (ahora: number) => {
        const t = Math.min(1, (ahora - inicio) / DESLIZAR_MS);
        el.scrollLeft = desde + (hasta - desde) * suavizar(t);
        if (t < 1) animacion.current = requestAnimationFrame(paso);
        else cortarDeslizamiento();
      };
      animacion.current = requestAnimationFrame(paso);
    },
    [posiciones, cortarDeslizamiento],
  );

  useEffect(() => cortarDeslizamiento, [cortarDeslizamiento]);

  /* -------- Avance automático --------
     Solo cuando nadie lo está usando: se para con el ratón encima, con el
     foco dentro (teclado) y durante 5 s tras tocarlo, arrastrarlo, girar la
     rueda o pulsar flechas y puntos. Tampoco corre fuera de pantalla, con la
     pestaña del navegador oculta, si no hay nada que mover (en `lg` caben
     las tres) ni con `prefers-reduced-motion`. Sin botón de pausa (decisión
     del usuario, dic 2026): lo paran el ratón encima y el foco. */
  const desborda = bordes.atras || bordes.adelante;
  const automatico = desborda && avanzaSolo;

  useEffect(() => {
    const el = pista.current;
    if (!el || !automatico) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      ([e]) => {
        estado.current.enPantalla = e.isIntersecting;
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    const id = window.setInterval(() => {
      const s = estado.current;
      if (document.hidden || !s.enPantalla || s.encima || s.foco) return;
      if (Date.now() - s.ultimoToque < AVANCE_MS) return;
      irA(s.adelante ? s.izquierda + 1 : 0);
    }, AVANCE_MS);
    return () => {
      io.disconnect();
      window.clearInterval(id);
    };
  }, [automatico, irA]);

  const tocado = () => {
    estado.current.ultimoToque = Date.now();
  };

  // Tocar la pista corta el deslizamiento en curso: manda el dedo.
  const tocadoEnPista = () => {
    tocado();
    cortarDeslizamiento();
  };

  /* -------- Arrastre con ratón (táctil y trackpad ya son nativos) -------- */

  function alPresionar(e: PointerEvent<HTMLDivElement>) {
    tocadoEnPista();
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
      // Sin imán mientras se arrastra: si no, la pista salta a cada tarjeta.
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
    // Un arrastre no es un clic: el «Adquirir» de debajo no se abre.
    anularClic.current = true;
    // Se suelta en la tarjeta más cercana.
    const pos = posiciones();
    let cercana = 0;
    pos.forEach((p, i) => {
      if (Math.abs(p - el.scrollLeft) < Math.abs(pos[cercana] - el.scrollLeft)) cercana = i;
    });
    // `irA` devuelve el imán al terminar de deslizarse.
    irA(cercana);
  }

  function alClicar(e: MouseEvent<HTMLDivElement>) {
    if (anularClic.current) {
      anularClic.current = false;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    /* Tocar la tarjeta que asoma cortada la trae a la vista en vez de abrir
       lo que haya debajo (dic 2026, decisión del usuario: no todo el mundo
       sabe que se desliza). Con teclado (`detail` 0) no: el foco ya la trae. */
    const el = pista.current;
    const tarjeta = (e.target as HTMLElement).closest<HTMLElement>("[data-indice]");
    if (!el || !tarjeta || e.detail === 0) return;
    const caja = el.getBoundingClientRect();
    const t = tarjeta.getBoundingClientRect();
    if (t.left >= caja.left - 2 && t.right <= caja.right + 2) return;
    e.preventDefault();
    e.stopPropagation();
    tocado();
    irA(Number(tarjeta.dataset.indice));
  }

  return (
    <section
      aria-roledescription="carrusel"
      aria-label={`Planes de ${modalidad}`}
      className="relative"
      onPointerDownCapture={tocado}
      onWheel={tocadoEnPista}
      onKeyDown={tocado}
      onMouseEnter={() => (estado.current.encima = true)}
      onMouseLeave={() => (estado.current.encima = false)}
      onFocus={() => (estado.current.foco = true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) estado.current.foco = false;
      }}
    >
      <div
        ref={pista}
        onScroll={medir}
        /* Mientras avanza solo no se anuncia cada cambio (sería un lector de
           pantalla hablando cada 3 s); parado, sí. */
        aria-live={automatico ? "off" : "polite"}
        onPointerDown={alPresionar}
        onPointerMove={alMover}
        onPointerUp={alSoltar}
        onPointerCancel={alSoltar}
        onClickCapture={alClicar}
        onDragStart={(e) => e.preventDefault()}
        /* El gesto horizontal es del carrusel, no de Lenis (scroll suave de
           la página): sin esto, la rueda lateral del trackpad no lo movía. */
        data-lenis-prevent-horizontal
        className={`sin-barra ${sangre} flex snap-x snap-mandatory gap-6 overflow-x-auto py-4 select-none lg:mx-0 lg:scroll-px-3 lg:px-3 [@media(pointer:fine)]:cursor-grab [@media(pointer:fine)]:active:cursor-grabbing`}
      >
        {planes.map((p, i) => (
          <div
            key={p.id}
            role="group"
            aria-roledescription="plan"
            aria-label={`${i + 1} de ${planes.length}: ${p.nombre}`}
            data-indice={i}
            className="flex shrink-0 basis-[85%] snap-start sm:basis-[calc((100%-1.5rem)/2)] lg:basis-[calc((100%-3rem)/3)]"
          >
            <TarjetaPlanCliente plan={p} />
          </div>
        ))}
      </div>

      {desborda && comparar && (
        <Comparar
          modalidad={modalidad}
          planes={planes}
          indice={indice}
          onIr={(i) => {
            tocado();
            irA(i);
          }}
        />
      )}

      {desborda && !comparar && (
        <div className="mt-6 flex items-center justify-center gap-4">
          <Flecha direccion="atras" activa={bordes.atras} onClick={() => irA(izquierda - 1)} />

          <div className="flex items-center gap-1">
            {planes.map((p, i) => (
              <button
                key={p.id}
                type="button"
                onClick={() => irA(i)}
                aria-label={`Ver ${p.nombre}`}
                aria-current={i === indice ? "true" : undefined}
                className="group flex size-9 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dorado"
              >
                <span
                  className={`block h-2 rounded-full transition-all duration-300 ${
                    i === indice ? "w-6 bg-dorado" : "w-2 bg-verde-300/40 group-hover:bg-verde-300"
                  }`}
                />
              </button>
            ))}
          </div>

          <Flecha direccion="adelante" activa={bordes.adelante} onClick={() => irA(izquierda + 1)} />
        </div>
      )}
    </section>
  );
}

/**
 * «Compara los planes de Fusión» (área de cliente): una fila por plan con sus
 * clases, lo que sale cada una y el precio. Hace de puntos: la fila de la
 * tarjeta a la vista va marcada (`aria-current`) y tocar otra lleva a la suya.
 * Ocupa el hueco que quedaba bajo la tarjeta y deja comparar sin deslizar.
 */
function Comparar({
  modalidad,
  planes,
  indice,
  onIr,
}: {
  modalidad: ModalidadPlan;
  planes: PlanParaTarjeta[];
  indice: number;
  onIr: (i: number) => void;
}) {
  return (
    <div className="mt-4">
      <p className="text-center text-xs tracking-wider text-verde-300 uppercase">Compara los planes de {modalidad}</p>
      <ul className="mt-3 overflow-hidden rounded-2xl border border-beige bg-white">
        {planes.map((p, i) => {
          const visto = i === indice;
          return (
            <li key={p.id} className="border-b border-beige last:border-b-0">
              <button
                type="button"
                onClick={() => onIr(i)}
                aria-current={visto ? "true" : undefined}
                aria-label={`Ver ${p.nombre}: ${p.resumen}, ${moneda(p.precio)}`}
                className={`relative flex min-h-[60px] w-full items-center gap-3 px-4 py-2.5 text-left transition-colors duration-300 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-dorado ${
                  visto ? "bg-arena" : "hover:bg-arena/60"
                }`}
              >
                {/* El filete dorado dice cuál está a la vista. */}
                <span
                  aria-hidden="true"
                  className={`absolute inset-y-2 left-0 w-1 rounded-r-full transition-colors duration-300 ${
                    visto ? "bg-dorado" : "bg-transparent"
                  }`}
                />
                <span aria-hidden="true" className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-verde">
                    {p.nombre}
                    {p.actual && <span className="font-normal text-dorado-tinta"> · Tu plan</span>}
                    {!p.actual && p.destacado && <span className="font-normal text-dorado-tinta"> · ★</span>}
                  </span>
                  <span className="block truncate text-xs text-verde-300">
                    {p.resumen}
                    {p.porClase !== null && ` · ${moneda(p.porClase)} c/u`}
                  </span>
                </span>
                <span aria-hidden="true" className="font-cifra shrink-0 text-base font-normal text-verde">
                  {moneda(p.precio)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** ‹ › en escritorio. En el móvil se desliza con el dedo y sobran. */
function Flecha({
  direccion,
  activa,
  onClick,
}: {
  direccion: "atras" | "adelante";
  activa: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!activa}
      aria-label={direccion === "atras" ? "Plan anterior" : "Plan siguiente"}
      className="hidden size-11 items-center justify-center rounded-full border border-beige bg-white text-verde shadow-soft transition-colors duration-300 hover:border-dorado hover:text-dorado-tinta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dorado disabled:cursor-default disabled:opacity-40 disabled:hover:border-beige disabled:hover:text-verde md:flex"
    >
      <svg className="size-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d={direccion === "atras" ? "M15 19l-7-7 7-7" : "M9 5l7 7-7 7"}
        />
      </svg>
    </button>
  );
}
