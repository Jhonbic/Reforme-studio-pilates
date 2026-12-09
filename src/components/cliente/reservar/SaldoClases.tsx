import Link from "next/link";
import { fecha as fechaCorta } from "@/lib/admin/format";
import type { MiCuenta } from "@/lib/cliente/datos";

/**
 * Lo que le queda del plan, arriba de «Reservar» y bien visible (dic 2026,
 * decisión del usuario: antes era una línea pequeña bajo el título). Una fila
 * por modalidad que traiga su plan (Fusión: las dos), con la cifra grande,
 * «de 8» y una barra de lo que queda. Debajo, hasta cuándo.
 *
 * La barra va `aria-hidden`: la cifra está escrita al lado.
 */
export default function SaldoClases({ cuenta, hoy }: { cuenta: MiCuenta; hoy: string }) {
  const filas = cuenta.saldo.filter((s) => s.total > 0);
  if (filas.length === 0) return null;
  const agotado = filas.every((s) => s.quedan <= 0);
  const empieza = cuenta.inicio && cuenta.inicio > hoy ? cuenta.inicio : null;

  return (
    <section aria-labelledby="saldo-clases" className="rounded-3xl border border-beige bg-white p-5 shadow-soft sm:p-6">
      <h2 id="saldo-clases" className="eyebrow text-dorado-tinta">
        Te quedan
      </h2>
      <ul className={`mt-3 grid gap-5 ${filas.length > 1 ? "sm:grid-cols-2" : ""}`}>
        {filas.map((s) => (
          <li key={s.tipo}>
            <p className="flex items-baseline gap-2 text-verde">
              <span className="font-cifra text-5xl leading-none font-light">{s.quedan}</span>
              <span className="text-base">
                {s.quedan === 1 ? "clase" : "clases"} de {s.tipo}
              </span>
              <span className="ml-auto text-sm text-verde-300">de {s.total}</span>
            </p>
            <div aria-hidden="true" className="mt-3 h-1.5 overflow-hidden rounded-full bg-beige">
              <div
                className="h-full rounded-full bg-dorado"
                style={{ width: `${Math.min(100, Math.max(0, (s.quedan / s.total) * 100))}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-verde-700">
        {empieza && <>Empieza el {fechaCorta(empieza, true)} · </>}
        {cuenta.vencimiento && <>Hasta el {fechaCorta(cuenta.vencimiento, true)}</>}
        {agotado && (
          <>
            {" "}
            · Ya usaste todas tus clases.{" "}
            <Link href="/mi-cuenta/planes" className="font-medium text-dorado-tinta underline underline-offset-4">
              Ver planes
            </Link>
          </>
        )}
      </p>
    </section>
  );
}
