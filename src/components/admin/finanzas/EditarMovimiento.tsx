"use client";

import { useState, useTransition } from "react";
import Modal from "@/components/admin/Modal";
import CampoSelect from "@/components/admin/campos/CampoSelect";
import CampoTexto from "@/components/admin/campos/CampoTexto";
import { useToast } from "@/context/ToastContext";
import { corregirCobro, editarGasto, editarIngreso } from "@/lib/admin/acciones";
import { CATEGORIAS_GASTO, CATEGORIAS_INGRESO, METODOS_PAGO } from "@/lib/admin/catalogos";
import { moneda } from "@/lib/admin/format";
import type { Movimiento } from "@/lib/admin/types";
import { soloDigitos } from "@/lib/validacion";

const BOTON_PRIMARIO =
  "inline-flex min-h-[44px] items-center justify-center rounded-full bg-dorado px-5 text-sm font-medium text-verde-900 transition-colors duration-300 hover:bg-dorado-dark";
const BOTON =
  "control-fx relative inline-flex min-h-[44px] items-center justify-center gap-2 overflow-hidden rounded-full border border-verde/40 px-5 text-sm text-verde-700 transition-colors duration-300 hover:border-dorado hover:text-verde";

type Campos = {
  importe: string;
  metodo: string;
  fecha: string;
  motivo: string;
  categoria: string;
  concepto: string;
};

function inicial(m: Movimiento): Campos {
  return {
    importe: String(m.importe),
    metodo: m.metodo,
    fecha: m.fecha,
    motivo: "",
    categoria: m.tipo === "cobro" ? "" : m.categoria,
    // En un ingreso suelto, «concepto» es su detalle (opcional).
    concepto: m.tipo === "gasto" ? m.concepto : m.tipo === "ingreso" ? (m.detalle ?? "") : "",
  };
}

/**
 * Corregir un movimiento del libro (dic 2026, pedido del usuario).
 *
 * El caso que lo motivó: un plan vendido POR FUERA con un descuento que la web
 * no tenía. Recepción lo cobra a precio de lista y Finanzas dice que entró
 * más de lo que entró. Aquí Administración lo deja en lo real.
 *
 * - **Cobro**: importe, método y fecha, con **motivo obligatorio**. Hubo
 *   atajos de −5/10/15/20 % y se quitaron (decisión del usuario): se quedaban
 *   marcados y estorbaban cuando el descuento era otro. La base guarda el original y quién lo cambió, y baja la membresía lo mismo:
 *   el cliente no queda «debiendo» el descuento.
 * - **Gasto**: todos sus datos menos el comprobante.
 */
export default function EditarMovimiento({ movimiento: m, hoy }: { movimiento: Movimiento; hoy: string }) {
  const { mostrarAviso } = useToast();
  const [abierto, setAbierto] = useState(false);
  const [v, setV] = useState<Campos>(() => inicial(m));
  const [errores, setErrores] = useState<Partial<Record<keyof Campos, string>>>({});
  const [errorEnvio, setErrorEnvio] = useState("");
  const [guardando, iniciar] = useTransition();

  const cobro = m.tipo === "cobro";
  /** El importe de partida para los descuentos: lo que se registró al cobrar. */
  const base = cobro ? (m.correccion?.importeOriginal ?? m.importe) : m.importe;
  const importe = Number(v.importe) || 0;
  const diferencia = importe - m.importe;

  function abrir() {
    setV(inicial(m));
    setErrores({});
    setErrorEnvio("");
    setAbierto(true);
  }

  function set<K extends keyof Campos>(campo: K, valor: string) {
    setV((p) => ({ ...p, [campo]: valor }));
    setErrores((e) => (e[campo] ? { ...e, [campo]: "" } : e));
  }

  function validar(): Partial<Record<keyof Campos, string>> {
    const e: Partial<Record<keyof Campos, string>> = {};
    // Un cobro puede quedar en $0 (plan regalado); un gasto no.
    if (v.importe === "") e.importe = "Escribe el importe.";
    else if (!cobro && importe === 0) e.importe = "El importe tiene que ser mayor que 0.";
    if (!v.fecha) e.fecha = "Elige la fecha.";
    else if (v.fecha > hoy) e.fecha = "La fecha no puede ser posterior a hoy.";
    if (cobro && v.motivo.trim().length < 3) e.motivo = "Escribe por qué se corrige.";
    if (!cobro && !v.categoria) e.categoria = "Elige una categoría.";
    if (m.tipo === "gasto" && v.concepto.trim().length < 3)
      e.concepto = "Describe el gasto en al menos 3 caracteres.";
    return e;
  }

  const sinCambios =
    importe === m.importe &&
    v.metodo === m.metodo &&
    v.fecha === m.fecha &&
    (m.tipo === "cobro" ||
      (m.tipo === "gasto" && v.categoria === m.categoria && v.concepto.trim() === m.concepto) ||
      (m.tipo === "ingreso" && v.categoria === m.categoria && v.concepto.trim() === (m.detalle ?? "")));

  function enviar(ev: React.FormEvent) {
    ev.preventDefault();
    const e = validar();
    setErrores(e);
    if (Object.values(e).some(Boolean)) return;

    setErrorEnvio("");
    iniciar(async () => {
      const cambio = { importe, metodo: v.metodo, fecha: v.fecha };
      const r =
        m.tipo === "cobro"
          ? await corregirCobro(m.id, cambio, v.motivo)
          : m.tipo === "ingreso"
            ? await editarIngreso(m.id, { ...cambio, categoria: v.categoria, detalle: v.concepto })
            : await editarGasto(m.id, { ...cambio, categoria: v.categoria, concepto: v.concepto });
      if (!r.ok) return setErrorEnvio(r.error);
      setAbierto(false);
      mostrarAviso(
        m.tipo === "cobro"
          ? `Cobro corregido: ahora ${moneda(importe)}.`
          : m.tipo === "ingreso"
            ? "Ingreso actualizado."
            : "Gasto actualizado.",
        "success",
      );
    });
  }

  const titulo = cobro ? "Corregir cobro" : m.tipo === "ingreso" ? "Editar ingreso" : "Editar gasto";

  return (
    <>
      <button
        type="button"
        onClick={abrir}
        className="font-semibold text-dorado-tinta hover:underline"
        aria-label={
          m.tipo === "cobro"
            ? `Corregir cobro de ${m.cliente}`
            : m.tipo === "ingreso"
              ? `Editar ingreso ${m.categoria}`
              : `Editar gasto ${m.concepto}`
        }
      >
        {cobro ? "Corregir" : "Editar"}
      </button>

      <Modal abierto={abierto} onCerrar={() => setAbierto(false)} titulo={titulo} tamano="md" cerrable={!guardando}>
        <form onSubmit={enviar} noValidate className="space-y-4 text-left">
          {m.tipo === "cobro" && (
            <div className="rounded-xl bg-arena px-4 py-3 text-sm text-verde-700">
              <p className="font-bold text-verde">
                Membresía {m.plan ?? ""} · {m.cliente}
              </p>
              <p className="text-xs text-verde-300">
                Registrado: <span className="font-cifra">{moneda(base)}</span>
                {m.correccion && (
                  <>
                    {" "}
                    · hoy figura <span className="font-cifra">{moneda(m.importe)}</span>
                  </>
                )}
              </p>
            </div>
          )}

          {!cobro && (
            <>
              <CampoSelect
                nombre="editar-categoria"
                etiqueta="Categoría"
                value={v.categoria}
                onChange={(e) => set("categoria", e.target.value)}
                error={errores.categoria}
                ancho
              >
                <option value="">Elige una…</option>
                {(m.tipo === "ingreso" ? CATEGORIAS_INGRESO : CATEGORIAS_GASTO).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </CampoSelect>
              <CampoTexto
                nombre="editar-concepto"
                etiqueta={m.tipo === "ingreso" ? "Detalle (opcional)" : "Concepto"}
                maxLength={200}
                value={v.concepto}
                onChange={(e) => set("concepto", e.target.value)}
                error={errores.concepto}
                autoComplete="off"
                ancho
              />
            </>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <CampoTexto
              nombre="editar-importe"
              etiqueta={cobro ? "Lo que pagó de verdad" : "Importe"}
              inputMode="numeric"
              pattern="\d*"
              value={v.importe}
              onChange={(e) => set("importe", soloDigitos(e.target.value))}
              error={errores.importe}
              ayuda={
                v.importe === ""
                  ? "En pesos, sin puntos."
                  : cobro && importe === 0
                    ? "$0 · no pagó nada (cortesía)"
                    : moneda(importe)
              }
              autoComplete="off"
            />
            <CampoTexto
              nombre="editar-fecha"
              etiqueta="Fecha"
              type="date"
              max={hoy}
              value={v.fecha}
              onChange={(e) => set("fecha", e.target.value)}
              error={errores.fecha}
            />
          </div>

          <CampoSelect
            nombre="editar-metodo"
            etiqueta="Cómo se pagó"
            value={v.metodo}
            onChange={(e) => set("metodo", e.target.value)}
            ancho
          >
            {METODOS_PAGO.map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </CampoSelect>

          {cobro && (
            <CampoTexto
              nombre="editar-motivo"
              etiqueta="Motivo"
              value={v.motivo}
              onChange={(e) => set("motivo", e.target.value)}
              error={errores.motivo}
              placeholder="Descuento del 15 % acordado por WhatsApp"
              maxLength={300}
              autoComplete="off"
              ancho
            />
          )}

          {/* Lo que va a pasar, antes de pulsar. */}
          {cobro && diferencia !== 0 && v.importe !== "" && (
            <div className="rounded-xl border border-beige px-4 py-3 text-sm text-verde-700" role="status">
              <p>
                Antes <span className="font-cifra">{moneda(m.importe)}</span> · Ahora{" "}
                <strong className="font-cifra">{moneda(importe)}</strong>
              </p>
              <p className="mt-1 text-xs text-verde-300">
                La membresía se ajusta a este valor.
              </p>
            </div>
          )}

          {errorEnvio && (
            <p
              role="alert"
              className="rounded-xl border border-[color-mix(in_srgb,var(--color-estado-grave)_30%,transparent)] bg-[color-mix(in_srgb,var(--color-estado-grave)_8%,transparent)] px-4 py-3 text-sm text-[var(--color-estado-grave)]"
            >
              {errorEnvio}
            </p>
          )}

          <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setAbierto(false)} disabled={guardando} className={BOTON}>
              <span className="control-sheen" aria-hidden="true" />
              Volver
            </button>
            <button
              type="submit"
              disabled={guardando || sinCambios}
              className={`${BOTON_PRIMARIO} disabled:opacity-60`}
            >
              {guardando ? "Guardando…" : "Guardar cambios"}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
