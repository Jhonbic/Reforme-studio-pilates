"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import Logo from "@/components/Logo";
import { diaLargo, diaRelativo } from "@/lib/admin/horario";
import { cancelarReserva, salirListaEspera } from "@/lib/cliente/acciones";
import type { ClasePasada, ClaseParaCliente, MiCuenta } from "@/lib/cliente/datos";
import { cubre as cubreDia } from "@/lib/cliente/inicio";
import {
  cancelable,
  diaInicial,
  diasDeTira,
  esAccionable,
  esParaMi,
  estadoParaMi,
  modalidadesDe,
  type EstadoParaMi,
} from "@/lib/cliente/reservar";
import { WHATSAPP_ESTUDIO } from "@/lib/contacto";
import HistorialMes from "./inicio/HistorialMes";
import ProximaClase from "./inicio/ProximaClase";
import TarjetaPlan from "./inicio/TarjetaPlan";
import ClasesDelDia from "./reservar/ClasesDelDia";
import HojaClase from "./reservar/HojaClase";
import MisReservas from "./reservar/MisReservas";
import PestanasClase, { type TipoVisto } from "./reservar/PestanasClase";
import SaldoClases from "./reservar/SaldoClases";
import TiraDias from "./reservar/TiraDias";

/** Recepción, para lo que no se puede hacer desde aquí. Mismo número que el
 *  footer de la web. */
const WHATSAPP = WHATSAPP_ESTUDIO;

/** Cuántas reservas enseña «También reservaste» (sin contar la grande de
 *  «Tu próxima clase»). En el móvil cada una ocupa ~90px: con 15 reservas,
 *  lo de debajo quedaba a cuatro pantallas. Las demás se ven en Reservar
 *  (dic 2026, decisión del usuario: antes se desplegaban aquí). */
const TAMBIEN_A_LA_VISTA = 3;

const BOTON =
  "inline-flex min-h-[44px] items-center justify-center rounded-full px-5 text-sm font-medium transition-colors duration-300 disabled:cursor-not-allowed disabled:opacity-60";

/** ¿Alguna membresía cubre ese día? Anuncia ANTES de pulsar lo que la base
 *  comprobará al reservar. */
function cubre(cuenta: MiCuenta, dia: string): boolean {
  return cubreDia(cuenta.cobertura, dia);
}

/**
 * El área de cliente: plan, próximas clases y reservar.
 *
 * Dos vistas (oct 2026, el área se partió en pestañas): `inicio` (saludo,
 * plan, próximas clases y lista de espera) y `reservar` (la agenda). Un solo
 * componente porque comparten las mismas reglas (qué día cubre el plan, qué
 * se puede cancelar) y el mismo aviso.
 *
 * Mobile-first: quien reserva lo hace casi siempre desde el móvil, camino del
 * estudio. Por eso «Reservar» (dic 2026) va de arriba abajo: lo que le queda,
 * sus reservas en una fila deslizable, una tira de catorce días y las clases
 * del día como tarjetas, de entrada solo las de su plan. Cada tarjeta abre la
 * hoja de la clase (`HojaClase`), que confirma antes de reservar.
 */
export default function PanelCliente({
  vista,
  cuenta,
  agenda,
  hoy,
  ahora: ahoraHHMM,
  horasParaCancelar,
  historial = [],
}: {
  vista: "inicio" | "reservar";
  cuenta: MiCuenta;
  agenda: ClaseParaCliente[];
  /** Sus clases ya empezadas (`getMiHistorial`), para el calendario del
   *  Inicio. La vista «reservar» no lo usa. */
  historial?: ClasePasada[];
  hoy: string;
  /** «HH:MM» de Bogotá, calculada en el SERVIDOR como `hoy`: calculada aquí al
   *  pintar, servidor y navegador podrían discrepar justo en el límite de las
   *  2 horas (error de hidratación). Solo decide si se ENSEÑA «Cancelar»; la
   *  regla de verdad está en la base. */
  ahora: string;
  /** El plazo para cancelar, de Configuración (`ajustes`): el mismo que
   *  aplica la base en `cancelar_mi_reserva`. */
  horasParaCancelar: number;
}) {
  const [dia, setDia] = useState(() => diaInicial(hoy, agenda, cuenta.cobertura));
  /** «Ver todas las clases»: también las que no son de su plan. Sin ninguna
   *  modalidad (sin plan), todo se ve desde el principio. */
  const [verTodas, setVerTodas] = useState(() => modalidadesDe(cuenta.saldo).length === 0);
  /** Pestaña de modalidad de «Clases para ti» (solo con plan Fusión). */
  const [tipoVisto, setTipoVisto] = useState<TipoVisto>("Todas");
  /** La clase de la hoja abierta, por id: tras reservar o cancelar la agenda
   *  se vuelve a pedir y el objeto viejo quedaría desfasado. */
  const [abiertaId, setAbiertaId] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const [enCurso, setEnCurso] = useState<string | null>(null);
  const [, iniciar] = useTransition();
  /** La hoja se abrió con «Cambiar» de Inicio: empieza en el paso de cambiar. */
  const [cambioDirecto, setCambioDirecto] = useState(false);

  const mias = agenda.filter((c) => c.reservada);
  const esperando = agenda.filter((c) => c.puestoEspera !== null);

  /* A qué clases se puede cambiar una reserva: con cupo, que su plan cubra y
     con clases de esa modalidad. Si es la MISMA modalidad, cambiar devuelve
     primero la clase de la reserva vieja, así que vale aunque hoy le quede 0. */
  function destinosPara(c: ClaseParaCliente) {
    return agenda.filter(
      (o) =>
        o.id !== c.id &&
        !o.reservada &&
        o.libres > 0 &&
        o.disponibles !== null &&
        cubre(cuenta, o.fecha) &&
        ((o.disponibles ?? 0) > 0 || o.tipo === c.tipo),
    );
  }
  const abierta = abiertaId ? (agenda.find((c) => c.id === abiertaId) ?? null) : null;
  const estadoDe = (c: ClaseParaCliente): EstadoParaMi => estadoParaMi(c, cuenta.cobertura);
  const modalidades = modalidadesDe(cuenta.saldo);
  const paraMi = (c: ClaseParaCliente) => esParaMi(c, cuenta.cobertura, modalidades);
  /* Con más de una modalidad (Fusión), pestañas Todas · Reformer · Mat. Filtran
     la tira y las clases del día, no «Tus reservas». Las privadas, solo en
     «Todas». */
  const conPestanas = modalidades.length > 1;
  const tipo = conPestanas ? tipoVisto : "Todas";
  const delTipo = (c: ClaseParaCliente) => tipo === "Todas" || c.tipo === tipo;
  const reservables: Record<string, number> = {};
  for (const c of agenda)
    if (delTipo(c) && esAccionable(estadoDe(c))) reservables[c.fecha] = (reservables[c.fecha] ?? 0) + 1;
  const nombre = cuenta.nombre.split(" ")[0];
  // De baja no reserva aunque le quede plan: la base lo impide.
  const conPlan = !["Sin plan", "Vencida", "De baja"].includes(cuenta.estado);

  function ejecutar(
    claseId: string,
    accion: () => Promise<{ ok: boolean; error?: string }>,
    /** `null` = sin aviso de éxito: el cambio ya se ve en la pantalla. */
    exito: string | null,
  ) {
    setMensaje(null);
    setEnCurso(claseId);
    iniciar(async () => {
      const r = await accion();
      setEnCurso(null);
      if (!r.ok) setMensaje({ tipo: "error", texto: r.error ?? "Algo falló." });
      else if (exito) setMensaje({ tipo: "ok", texto: exito });
    });
  }

  const [hh, mm] = ahoraHHMM.split(":").map(Number);
  const ahora = hh * 60 + mm;

  /** Lo que se puede hacer con una reserva: Cambiar y Cancelar mientras
   *  falte más que el plazo; si no, por qué ya no y a quién acudir. Lo usan
   *  «Tu próxima clase» y la lista «También reservaste».
   *
   *  Cambiar va en verde lleno y Cancelar neutro (dic 2026, decisión del
   *  usuario): cambiar es lo habitual; cancelar no se empuja. */
  function accionesDe(c: ClaseParaCliente) {
    const puede = cancelable(c, hoy, ahora, horasParaCancelar);
    return (
      <>
        {puede ? (
          <div className="flex shrink-0 gap-2">
            {/* Cambiar = cancelar + reservar otra de una vez: si la
                nueva no entra, la reserva vieja se queda. Las
                privadas no: se acuerdan con recepción. */}
            {c.disponibles !== null && (
              <button
                type="button"
                disabled={enCurso === c.id}
                aria-haspopup="dialog"
                /* La misma hoja que en «Reservar», ya en el paso de elegir
                   día y hora (dic 2026): antes desplegaba aquí un selector
                   con las dos semanas enteras. */
                onClick={() => {
                  setCambioDirecto(true);
                  setAbiertaId(c.id);
                }}
                className={`${BOTON} bg-verde text-arena hover:bg-verde-900`}
                aria-label={`Cambiar la reserva de ${c.tipo}, ${diaRelativo(c.fecha, hoy).toLowerCase()} a las ${c.horaInicio}, por otra clase`}
              >
                Cambiar
              </button>
            )}
            <button
              type="button"
              disabled={enCurso === c.id}
              onClick={() =>
                ejecutar(
                  c.id,
                  () => cancelarReserva(c.id),
                  `Reserva cancelada: ${c.tipo} de las ${c.horaInicio}. El cupo queda libre para otra persona.`,
                )
              }
              className={`${BOTON} border border-verde/30 text-verde-700 hover:border-error/60 hover:text-error`}
              /* Con el día: dos «Reformer de las 07:00» en días distintos se
                 anunciaban igual y no se sabía cuál se cancelaba. */
              aria-label={`Cancelar la reserva de ${c.tipo}, ${diaRelativo(c.fecha, hoy).toLowerCase()} a las ${c.horaInicio}`}
            >
              {enCurso === c.id ? "Un momento…" : "Cancelar"}
            </button>
          </div>
        ) : (
          /* Pasado el plazo no se esconde sin más: se dice por qué
             y a quién acudir. */
          <p className="max-w-[9rem] shrink-0 text-right text-xs text-verde-300">
            Faltan menos de {horasParaCancelar} h: para cancelar,{" "}
            <a
              href={WHATSAPP}
              target="_blank"
              rel="noopener noreferrer"
              className="text-dorado-tinta underline"
            >
              escríbenos
            </a>
          </p>
        )}
      </>
    );
  }

  return (
    <div className="space-y-8">
      {/* Saludo: la fecha encima (eyebrow) y cuántas clases tiene. */}
      {vista === "inicio" && (
        <header className="pb-2 text-center md:text-left">
          {/* En el móvil no hay cabecera: el isotipo abre el Inicio para que
              la marca esté en pantalla. Solo aquí: en las demás secciones
              sobraba (dic 2026, decisión del usuario). En escritorio ya está
              en la lateral. */}
          <div className="mb-6 flex justify-center lg:hidden">
            <Logo size={52} withWordmark={false} href="/mi-cuenta" className="text-verde" />
          </div>
          <p className="eyebrow text-dorado-tinta">{diaLargo(hoy)}</p>
          <h1 className="mt-3 font-display text-[2.75rem] leading-[1.05] text-verde sm:text-5xl">Hola, {nombre}</h1>
          <p className="mt-3 text-verde-700">
            {mias.length === 0
              ? "No tienes clases reservadas en los próximos días."
              : `Tienes ${mias.length} ${mias.length === 1 ? "clase reservada" : "clases reservadas"}.`}
          </p>
        </header>
      )}

      {/* En «Reservar», arriba: lo que le queda, para decidir antes de mirar
          la agenda. Sin plan, el porqué y adónde ir. */}
      {vista === "reservar" && (
        <section>
          <h1 className="font-display text-3xl text-verde sm:text-4xl">Reservar una clase</h1>
          {conPlan ? (
            <div className="mt-5">
              <SaldoClases cuenta={cuenta} hoy={hoy} />
            </div>
          ) : (
            <p className="mt-3 rounded-2xl border border-dorado/50 bg-dorado/10 p-4 text-sm text-verde-700">
              {cuenta.estado === "De baja"
                ? "Tu cuenta está inactiva: escríbenos o pasa por recepción y la volvemos a activar."
                : "Para reservar necesitas un plan vigente. "}
              {cuenta.estado !== "De baja" && (
                <Link href="/mi-cuenta/planes" className="font-medium text-dorado-tinta underline underline-offset-4">
                  Ver los planes
                </Link>
              )}
            </p>
          )}
        </section>
      )}

      {/* Un solo mensaje para las dos acciones, leído por lectores de pantalla:
          nunca hay dos avisos a la vez. */}
      <div aria-live="polite">
        {mensaje && (
          <p
            className={`rounded-xl px-4 py-3 text-sm ${
              mensaje.tipo === "ok"
                ? "border border-[color-mix(in_srgb,var(--color-estado-ok)_30%,transparent)] bg-[color-mix(in_srgb,var(--color-estado-ok)_10%,transparent)] text-[var(--color-estado-ok)]"
                : "border border-error/40 bg-error/5 text-error"
            }`}
          >
            {mensaje.texto}
          </p>
        )}
      </div>

      {/* Inicio: a la izquierda lo que tiene (plan, próxima clase, lista de
          espera); a la derecha el calendario de sus clases. En el móvil,
          una sola columna en ese orden. */}
      {vista === "inicio" && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
          <div className="min-w-0 space-y-6">
            <TarjetaPlan cuenta={cuenta} conPlan={conPlan} hoy={hoy} />

            {/* Sin plan ni reservas no se pinta: la tarjeta del plan ya
                dice por qué no puede reservar. */}
            {(conPlan || mias.length > 0) && (
              <ProximaClase
                clase={mias[0]}
                hoy={hoy}
                ahoraMin={ahora}
                conPlan={conPlan}
                acciones={mias[0] ? accionesDe(mias[0]) : null}
              />
            )}

            {/* El resto de sus reservas, en pequeño. */}
            {mias.length > 1 && (
              <section aria-labelledby="mas-reservas">
                <h2 id="mas-reservas" className="font-display text-2xl text-verde">
                  También reservaste
                </h2>
                <ul className="mt-3 grid gap-3">
                  {mias.slice(1, 1 + TAMBIEN_A_LA_VISTA).map((c) => (
                    <li
                      key={c.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-beige bg-white p-4"
                    >
                      <div className="min-w-0">
                        <p className="text-xs uppercase tracking-wider text-dorado-tinta first-letter:uppercase">
                          {diaRelativo(c.fecha, hoy)}
                        </p>
                        <p className="font-cifra text-lg font-normal text-verde">
                          {c.horaInicio} <span className="text-verde-300">→ {c.horaFin}</span>
                        </p>
                        <p className="truncate text-sm text-verde-700">
                          {c.tipo} · {c.instructora}
                        </p>
                      </div>
                      {accionesDe(c)}
                    </li>
                  ))}
                </ul>
                {mias.length - 1 > TAMBIEN_A_LA_VISTA && (
                  <Link
                    href="/mi-cuenta/reservar"
                    className="mt-1 inline-flex min-h-[44px] items-center gap-1 text-sm text-dorado-tinta underline-offset-4 hover:underline"
                  >
                    Ver todas tus reservas en Reservar <span aria-hidden="true">→</span>
                  </Link>
                )}
              </section>
            )}

            {/* En lista de espera: dónde está y cómo salir. */}
            {esperando.length > 0 && (
              <section aria-labelledby="esperando-cupo">
                <h2 id="esperando-cupo" className="font-display text-2xl text-verde">
                  Esperando cupo
                </h2>
                <p className="mt-1 text-sm text-verde-700">
                  Si alguien cancela con al menos {horasParaCancelar} h de antelación, entras solo y la
                  clase aparece en tus reservas (se descuenta de tu plan).
                </p>
                <ul className="mt-3 grid gap-3">
                  {esperando.map((c) => (
                    <li
                      key={c.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-dashed border-dorado/60 bg-white p-4"
                    >
                      <div className="min-w-0">
                        <p className="text-xs uppercase tracking-wider text-dorado-tinta first-letter:uppercase">
                          {diaRelativo(c.fecha, hoy)} · puesto {c.puestoEspera}
                        </p>
                        <p className="font-cifra text-lg font-normal text-verde">
                          {c.horaInicio} <span className="text-verde-300">→ {c.horaFin}</span>
                        </p>
                        <p className="truncate text-sm text-verde-700">
                          {c.tipo} · {c.instructora}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={enCurso === c.id}
                        onClick={() =>
                          ejecutar(
                            c.id,
                            () => salirListaEspera(c.id),
                            `Saliste de la lista de espera de ${c.tipo} de las ${c.horaInicio}.`,
                          )
                        }
                        className={`${BOTON} shrink-0 border border-verde/30 text-verde-700 hover:border-error/60 hover:text-error`}
                        aria-label={`Salir de la lista de espera de ${c.tipo}, ${diaRelativo(c.fecha, hoy).toLowerCase()} a las ${c.horaInicio}`}
                      >
                        Salir
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

          </div>

          <div className="min-w-0">
            <HistorialMes historial={historial} agenda={agenda} hoy={hoy} />
          </div>
        </div>
      )}

      {/* Reservar (dic 2026, rehecha a petición del usuario): sus reservas
          en una fila, una tira de catorce días y las clases del día como
          tarjetas. Cada una abre la hoja. */}
      {vista === "reservar" && (
        <div className="space-y-8">
          <MisReservas
            clases={agenda.filter((c) => c.reservada || c.puestoEspera !== null)}
            hoy={hoy}
            onAbrir={(c) => setAbiertaId(c.id)}
          />
          <section aria-labelledby="clases-para-ti" className="space-y-4">
            <TiraDias
              titulo={
                <h2 id="clases-para-ti" className="font-display text-2xl text-verde">
                  {modalidades.length > 0 ? "Clases para ti" : "Clases"}
                </h2>
              }
              entre={
                conPestanas && (
                  <PestanasClase
                    opciones={["Todas", ...modalidades]}
                    activa={tipo}
                    saldo={cuenta.saldo}
                    onCambiar={setTipoVisto}
                  />
                )
              }
              dias={diasDeTira(hoy)}
              dia={dia}
              hoy={hoy}
              reservables={reservables}
              onDia={setDia}
            />
            <ClasesDelDia
              dia={dia}
              hoy={hoy}
              clases={agenda.filter((c) => c.fecha === dia && delTipo(c))}
              paraMi={paraMi}
              estadoDe={estadoDe}
              verTodas={verTodas}
              onVerTodas={setVerTodas}
              onAbrir={(c) => setAbiertaId(c.id)}
              pestana={conPestanas ? tipo : undefined}
            />
          </section>
        </div>
      )}

      {/* La hoja de la clase, para las dos vistas. Con `key`: cada clase abre
          una hoja limpia (sin el error ni el «Cambiar» de la anterior). */}
      {abierta && (
        <HojaClase
          key={abierta.id}
          clase={abierta}
          estado={estadoDe(abierta)}
          hoy={hoy}
          ahoraMin={ahora}
          horasParaCancelar={horasParaCancelar}
          destinos={abierta.reservada ? destinosPara(abierta) : []}
          empezarCambiando={cambioDirecto}
          onCerrar={() => {
            setAbiertaId(null);
            setCambioDirecto(false);
          }}
        />
      )}
    </div>
  );
}
