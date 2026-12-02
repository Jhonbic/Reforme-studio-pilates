"use client";

import { useState, useTransition } from "react";
import Card from "@/components/admin/Card";
import CardHeader from "@/components/admin/CardHeader";
import Modal from "@/components/admin/Modal";
import CampoSelect from "@/components/admin/campos/CampoSelect";
import CampoTexto from "@/components/admin/campos/CampoTexto";
import { useToast } from "@/context/ToastContext";
import {
  anotarPorCobrar,
  cobrarCuenta,
  editarPorCobrar,
  quitarPorCobrar,
} from "@/lib/admin/acciones";
import { CATEGORIAS_INGRESO, METODOS_PAGO } from "@/lib/admin/catalogos";
import { fecha, moneda } from "@/lib/admin/format";
import { sumarDias } from "@/lib/admin/horario";
import type { CuentaPorCobrar } from "@/lib/admin/types";
import { nombrePropio, sinDigitos, soloDigitos } from "@/lib/validacion";

const BOTON_PRIMARIO =
  "inline-flex min-h-[44px] items-center justify-center rounded-full bg-dorado px-5 text-sm font-medium text-verde-900 transition-colors duration-300 hover:bg-dorado-dark";
const BOTON =
  "control-fx relative inline-flex min-h-[44px] items-center justify-center gap-2 overflow-hidden rounded-full border border-verde/40 px-5 text-sm text-verde-700 transition-colors duration-300 hover:border-dorado hover:text-verde";
const BOTON_FILA =
  "inline-flex min-h-[36px] items-center rounded-full px-3 text-sm font-semibold text-dorado-tinta hover:underline";
const AVISO_ERROR =
  "rounded-xl border border-[color-mix(in_srgb,var(--color-estado-grave)_30%,transparent)] bg-[color-mix(in_srgb,var(--color-estado-grave)_8%,transparent)] px-4 py-3 text-sm text-[var(--color-estado-grave)]";

/** Cuándo dijo que pagaría, en palabras. */
function promesa(c: CuentaPorCobrar, hoy: string): { texto: string; atrasada: boolean } | null {
  if (!c.pagaraEl) return null;
  if (c.pagaraEl < hoy) return { texto: `Iba a pagar el ${fecha(c.pagaraEl)}`, atrasada: true };
  if (c.pagaraEl === hoy) return { texto: "Pagará hoy", atrasada: false };
  if (c.pagaraEl === sumarDias(hoy, 1)) return { texto: "Pagará mañana", atrasada: false };
  return { texto: `Pagará el ${fecha(c.pagaraEl)}`, atrasada: false };
}

/**
 * Cuentas por cobrar (dic 2026, pedido del usuario): gente que va a pagar y
 * todavía no ha pagado, anotada SIN cliente registrado (decisión del usuario).
 *
 * - No es dinero que haya entrado: no suma en Ingresos ni en Utilidad, y no
 *   obedece al periodo (se debe HOY, se anotara cuando se anotara).
 * - «Cobrado» la convierte en un ingreso suelto (`cobrar_cuenta`, una
 *   transacción): aparece en el libro y desaparece de aquí a la vez.
 * - Las que pasaron el día en que dijeron que pagarían salen en ámbar con ▲.
 */
export default function PorCobrar({ cuentas, hoy }: { cuentas: CuentaPorCobrar[]; hoy: string }) {
  const [editando, setEditando] = useState<CuentaPorCobrar | "nueva" | null>(null);
  const [cobrando, setCobrando] = useState<CuentaPorCobrar | null>(null);

  const total = cuentas.reduce((t, c) => t + c.importe, 0);
  const atrasadas = cuentas.filter((c) => c.pagaraEl && c.pagaraEl < hoy).length;

  return (
    <Card>
      <CardHeader
        titulo="Por cobrar"
        descripcion="Gente que va a pagar y todavía no ha pagado. No cuenta en los ingresos hasta que se cobra."
        accion={
          <button type="button" onClick={() => setEditando("nueva")} className={BOTON}>
            <span className="control-sheen" aria-hidden="true" />
            <span aria-hidden="true">+</span>
            Anotar
          </button>
        }
      />

      {cuentas.length === 0 ? (
        <p className="mt-6 text-sm text-verde-300">Nadie debe nada.</p>
      ) : (
        <>
          <p className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm text-verde-700">
            <span className="font-cifra text-2xl font-light text-verde">{moneda(total)}</span>
            <span>
              {cuentas.length === 1 ? "1 cuenta pendiente" : `${cuentas.length} cuentas pendientes`}
            </span>
            {atrasadas > 0 && (
              <span className="text-[var(--color-estado-aviso)]">
                ▲ {atrasadas === 1 ? "1 atrasada" : `${atrasadas} atrasadas`}
              </span>
            )}
          </p>

          <ul className="mt-4 divide-y divide-beige border-t border-beige">
            {cuentas.map((c) => (
              <FilaCuenta
                key={c.id}
                cuenta={c}
                hoy={hoy}
                onCobrar={() => setCobrando(c)}
                onEditar={() => setEditando(c)}
              />
            ))}
          </ul>
        </>
      )}

      {editando && (
        <FormularioCuenta
          cuenta={editando === "nueva" ? null : editando}
          hoy={hoy}
          onCerrar={() => setEditando(null)}
        />
      )}
      {cobrando && <DialogoCobrar cuenta={cobrando} hoy={hoy} onCerrar={() => setCobrando(null)} />}
    </Card>
  );
}

function FilaCuenta({
  cuenta: c,
  hoy,
  onCobrar,
  onEditar,
}: {
  cuenta: CuentaPorCobrar;
  hoy: string;
  onCobrar: () => void;
  onEditar: () => void;
}) {
  const { mostrarAviso } = useToast();
  const [confirmando, setConfirmando] = useState(false);
  const [quitando, iniciar] = useTransition();
  const p = promesa(c, hoy);

  function quitar() {
    if (!confirmando) return setConfirmando(true);
    iniciar(async () => {
      const r = await quitarPorCobrar(c.id);
      setConfirmando(false);
      mostrarAviso(r.ok ? `Se quitó la cuenta de ${c.nombre}.` : r.error, r.ok ? "success" : "error");
    });
  }

  return (
    <li className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-4">
      <div className="min-w-0 flex-1">
        <p className="font-bold text-verde">{c.nombre}</p>
        <p className="text-sm text-verde-700">
          {c.categoria}
          {c.detalle && <> · {c.detalle}</>}
        </p>
        <p className="text-xs text-verde-300">
          Anotado el {fecha(c.anotado)}
          {p && (
            <>
              {" · "}
              <span className={p.atrasada ? "font-semibold text-[var(--color-estado-aviso)]" : ""}>
                {p.atrasada && "▲ "}
                {p.texto}
              </span>
            </>
          )}
        </p>
      </div>
      <p className="font-cifra text-lg text-verde sm:w-32 sm:text-right">{moneda(c.importe)}</p>
      <div className="-ml-3 flex flex-wrap items-center sm:ml-0">
        <button
          type="button"
          onClick={onCobrar}
          className={BOTON_FILA}
          aria-label={`Cobrado: ${c.nombre}, ${moneda(c.importe)}`}
        >
          Cobrado
        </button>
        <button type="button" onClick={onEditar} className={BOTON_FILA} aria-label={`Editar la cuenta de ${c.nombre}`}>
          Editar
        </button>
        <button
          type="button"
          onClick={quitar}
          onBlur={() => setConfirmando(false)}
          disabled={quitando}
          className={`${BOTON_FILA} ${confirmando ? "text-[var(--color-estado-grave)]" : ""}`}
          aria-label={confirmando ? `Confirmar: quitar la cuenta de ${c.nombre}` : `Quitar la cuenta de ${c.nombre}`}
        >
          {quitando ? "Quitando…" : confirmando ? "¿Quitar? Pulsa otra vez" : "Quitar"}
        </button>
      </div>
    </li>
  );
}

type Campos = { nombre: string; categoria: string; detalle: string; importe: string; pagaraEl: string };

function FormularioCuenta({
  cuenta,
  hoy,
  onCerrar,
}: {
  cuenta: CuentaPorCobrar | null;
  hoy: string;
  onCerrar: () => void;
}) {
  const { mostrarAviso } = useToast();
  const [v, setV] = useState<Campos>(() => ({
    nombre: cuenta?.nombre ?? "",
    categoria: cuenta?.categoria ?? "Clase suelta",
    detalle: cuenta?.detalle ?? "",
    importe: cuenta ? String(cuenta.importe) : "",
    pagaraEl: cuenta?.pagaraEl ?? "",
  }));
  const [errores, setErrores] = useState<Partial<Record<keyof Campos, string>>>({});
  const [errorEnvio, setErrorEnvio] = useState("");
  const [guardando, iniciar] = useTransition();

  function set<K extends keyof Campos>(campo: K, valor: string) {
    setV((p) => ({ ...p, [campo]: valor }));
    setErrores((e) => (e[campo] ? { ...e, [campo]: "" } : e));
  }

  function enviar(ev: React.FormEvent) {
    ev.preventDefault();
    const e: Partial<Record<keyof Campos, string>> = {};
    if (v.nombre.trim().length < 2) e.nombre = "Escribe quién debe.";
    if (!(Number(v.importe) > 0)) e.importe = "Escribe cuánto debe.";
    setErrores(e);
    if (Object.values(e).some(Boolean)) return;

    setErrorEnvio("");
    iniciar(async () => {
      const borrador = { ...v, importe: Number(v.importe) };
      const r = cuenta ? await editarPorCobrar(cuenta.id, borrador) : await anotarPorCobrar(borrador);
      if (!r.ok) return setErrorEnvio(r.error);
      onCerrar();
      mostrarAviso(cuenta ? "Cuenta actualizada." : `Anotado: ${nombrePropio(v.nombre)} debe ${moneda(Number(v.importe))}.`, "success");
    });
  }

  return (
    <Modal abierto onCerrar={onCerrar} titulo={cuenta ? "Editar cuenta por cobrar" : "Anotar cuenta por cobrar"} tamano="md" cerrable={!guardando}>
      <form onSubmit={enviar} noValidate className="space-y-4 text-left">
        <CampoTexto
          nombre="cobrar-nombre"
          etiqueta="Quién debe"
          value={v.nombre}
          onChange={(e) => set("nombre", sinDigitos(e.target.value))}
          error={errores.nombre}
          maxLength={120}
          autoComplete="off"
          ancho
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <CampoSelect
            nombre="cobrar-categoria"
            etiqueta="Qué debe"
            value={v.categoria}
            onChange={(e) => set("categoria", e.target.value)}
          >
            {CATEGORIAS_INGRESO.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </CampoSelect>
          <CampoTexto
            nombre="cobrar-importe"
            etiqueta="Importe"
            inputMode="numeric"
            pattern="\d*"
            value={v.importe}
            onChange={(e) => set("importe", soloDigitos(e.target.value))}
            error={errores.importe}
            ayuda={v.importe ? moneda(Number(v.importe)) : "En pesos, sin puntos."}
            autoComplete="off"
          />
        </div>
        <CampoTexto
          nombre="cobrar-detalle"
          etiqueta="Detalle (opcional)"
          value={v.detalle}
          onChange={(e) => set("detalle", e.target.value)}
          placeholder="Reformer del martes 7:00"
          maxLength={200}
          autoComplete="off"
          ancho
        />
        <CampoTexto
          nombre="cobrar-pagara"
          etiqueta="Dijo que pagaría el (opcional)"
          type="date"
          min={cuenta ? undefined : hoy}
          value={v.pagaraEl}
          onChange={(e) => set("pagaraEl", e.target.value)}
        />

        {errorEnvio && (
          <p role="alert" className={AVISO_ERROR}>
            {errorEnvio}
          </p>
        )}

        <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
          <button type="button" onClick={onCerrar} disabled={guardando} className={BOTON}>
            <span className="control-sheen" aria-hidden="true" />
            Volver
          </button>
          <button type="submit" disabled={guardando} className={`${BOTON_PRIMARIO} disabled:opacity-60`}>
            {guardando ? "Guardando…" : cuenta ? "Guardar cambios" : "Anotar"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function DialogoCobrar({ cuenta: c, hoy, onCerrar }: { cuenta: CuentaPorCobrar; hoy: string; onCerrar: () => void }) {
  const { mostrarAviso } = useToast();
  const [metodo, setMetodo] = useState("Efectivo");
  const [dia, setDia] = useState(hoy);
  const [error, setError] = useState("");
  const [guardando, iniciar] = useTransition();

  function enviar(ev: React.FormEvent) {
    ev.preventDefault();
    if (!dia || dia > hoy) return setError("La fecha no puede ser posterior a hoy.");
    setError("");
    iniciar(async () => {
      const r = await cobrarCuenta(c.id, metodo, dia);
      if (!r.ok) return setError(r.error);
      onCerrar();
      mostrarAviso(`Cobrado: ${moneda(c.importe)} de ${c.nombre}. Ya está en los ingresos.`, "success");
    });
  }

  return (
    <Modal abierto onCerrar={onCerrar} titulo="Registrar el cobro" tamano="md" cerrable={!guardando}>
      <form onSubmit={enviar} noValidate className="space-y-4 text-left">
        <div className="rounded-xl bg-arena px-4 py-3 text-sm text-verde-700">
          <p className="font-bold text-verde">{c.nombre}</p>
          <p>
            {c.categoria}
            {c.detalle && <> · {c.detalle}</>} · <span className="font-cifra">{moneda(c.importe)}</span>
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <CampoSelect nombre="cobro-metodo" etiqueta="Cómo pagó" value={metodo} onChange={(e) => setMetodo(e.target.value)}>
            {METODOS_PAGO.map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </CampoSelect>
          <CampoTexto
            nombre="cobro-fecha"
            etiqueta="Fecha del pago"
            type="date"
            max={hoy}
            value={dia}
            onChange={(e) => setDia(e.target.value)}
          />
        </div>
        <p className="text-xs text-verde-300">
          Pasa a los ingresos como «{c.categoria}» y sale de esta lista. Si pagó otro importe, edita la cuenta antes.
        </p>

        {error && (
          <p role="alert" className={AVISO_ERROR}>
            {error}
          </p>
        )}

        <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
          <button type="button" onClick={onCerrar} disabled={guardando} className={BOTON}>
            <span className="control-sheen" aria-hidden="true" />
            Volver
          </button>
          <button type="submit" disabled={guardando} className={`${BOTON_PRIMARIO} disabled:opacity-60`}>
            {guardando ? "Guardando…" : `Cobrar ${moneda(c.importe)}`}
          </button>
        </div>
      </form>
    </Modal>
  );
}
