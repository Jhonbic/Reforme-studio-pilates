"use client";

import { useState, useTransition } from "react";
import Modal from "@/components/admin/Modal";
import CampoSelect from "@/components/admin/campos/CampoSelect";
import CampoTexto from "@/components/admin/campos/CampoTexto";
import { useToast } from "@/context/ToastContext";
import { registrarIngreso } from "@/lib/admin/acciones";
import { CATEGORIAS_INGRESO, METODOS_PAGO } from "@/lib/admin/catalogos";
import { moneda } from "@/lib/admin/format";
import { soloDigitos } from "@/lib/validacion";

const BOTON_PRIMARIO =
  "inline-flex min-h-[44px] items-center justify-center rounded-full bg-dorado px-5 text-sm font-medium text-verde-900 transition-colors duration-300 hover:bg-dorado-dark";
const BOTON =
  "control-fx relative inline-flex min-h-[44px] items-center justify-center gap-2 overflow-hidden rounded-full border border-verde/40 px-5 text-sm text-verde-700 transition-colors duration-300 hover:border-dorado hover:text-verde";

type Campos = { categoria: string; detalle: string; importe: string; fecha: string; metodo: string };

/**
 * Anotar un ingreso sin cliente (dic 2026, pedido del usuario): alguien que
 * vino a una sola clase y no tiene sentido darlo de alta. Va directo a
 * Finanzas (tabla `ingresos`) y cuenta en la utilidad, en «De dónde entra»,
 * en el libro y en el Excel. Arranca en «Clase suelta», con fecha de hoy y
 * efectivo: lo normal en el mostrador.
 */
export default function RegistrarIngreso({ hoy }: { hoy: string }) {
  const { mostrarAviso } = useToast();
  const vacio: Campos = { categoria: "Clase suelta", detalle: "", importe: "", fecha: hoy, metodo: "Efectivo" };
  const [abierto, setAbierto] = useState(false);
  const [v, setV] = useState<Campos>(vacio);
  const [errores, setErrores] = useState<Partial<Record<keyof Campos, string>>>({});
  const [errorEnvio, setErrorEnvio] = useState("");
  const [guardando, iniciar] = useTransition();

  function abrir() {
    setV(vacio);
    setErrores({});
    setErrorEnvio("");
    setAbierto(true);
  }

  function set<K extends keyof Campos>(campo: K, valor: string) {
    setV((p) => ({ ...p, [campo]: valor }));
    setErrores((e) => (e[campo] ? { ...e, [campo]: "" } : e));
  }

  function enviar(ev: React.FormEvent) {
    ev.preventDefault();
    const e: Partial<Record<keyof Campos, string>> = {};
    if (!(Number(v.importe) > 0)) e.importe = "Escribe cuánto pagó.";
    if (!v.fecha) e.fecha = "Elige la fecha.";
    else if (v.fecha > hoy) e.fecha = "La fecha no puede ser posterior a hoy.";
    setErrores(e);
    if (Object.values(e).some(Boolean)) return;

    setErrorEnvio("");
    iniciar(async () => {
      const importe = Number(v.importe);
      const r = await registrarIngreso({
        categoria: v.categoria,
        detalle: v.detalle,
        importe,
        fecha: v.fecha,
        metodo: v.metodo,
      });
      if (!r.ok) return setErrorEnvio(r.error);
      setAbierto(false);
      mostrarAviso(`Ingreso de ${moneda(importe)} registrado.`, "success");
    });
  }

  return (
    <>
      <button type="button" onClick={abrir} className={BOTON}>
        <span className="control-sheen" aria-hidden="true" />
        <span aria-hidden="true">+</span>
        Registrar ingreso
      </button>

      <Modal abierto={abierto} onCerrar={() => setAbierto(false)} titulo="Registrar ingreso" tamano="md" cerrable={!guardando}>
        <form onSubmit={enviar} noValidate className="space-y-4 text-left">
          <CampoSelect
            nombre="ingreso-categoria"
            etiqueta="Qué se cobró"
            value={v.categoria}
            onChange={(e) => set("categoria", e.target.value)}
            ancho
          >
            {CATEGORIAS_INGRESO.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </CampoSelect>

          <CampoTexto
            nombre="ingreso-detalle"
            etiqueta="Detalle (opcional)"
            value={v.detalle}
            onChange={(e) => set("detalle", e.target.value)}
            placeholder="Laura · Reformer de las 7:00"
            maxLength={200}
            autoComplete="off"
            ancho
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <CampoTexto
              nombre="ingreso-importe"
              etiqueta="Importe"
              inputMode="numeric"
              pattern="\d*"
              value={v.importe}
              onChange={(e) => set("importe", soloDigitos(e.target.value))}
              error={errores.importe}
              ayuda={v.importe ? moneda(Number(v.importe)) : "En pesos, sin puntos."}
              autoComplete="off"
            />
            <CampoTexto
              nombre="ingreso-fecha"
              etiqueta="Fecha"
              type="date"
              max={hoy}
              value={v.fecha}
              onChange={(e) => set("fecha", e.target.value)}
              error={errores.fecha}
            />
          </div>

          <CampoSelect
            nombre="ingreso-metodo"
            etiqueta="Cómo pagó"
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
            <button type="submit" disabled={guardando} className={`${BOTON_PRIMARIO} disabled:opacity-60`}>
              {guardando ? "Guardando…" : "Registrar ingreso"}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
