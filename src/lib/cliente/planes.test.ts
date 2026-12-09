import { describe, expect, it } from "vitest";
import { moneda } from "@/lib/admin/format";
import type { PlanALaVenta } from "@/lib/admin/planesVenta";
import { aTarjetaPlan, beneficiosDe, clasesDe, pestanaInicial } from "./planes";

describe("lo que incluye un plan", () => {
  it("las clases de cada tipo, el precio por clase y las características", () => {
    expect(beneficiosDe({ clasesReformer: 8, clasesMat: 4, caracteristicas: [" Toalla incluida ", ""] }, 600000)).toEqual([
      "8 clases de Reformer",
      "4 clases de Mat",
      `${moneda(50000)} por clase`,
      "Toalla incluida",
    ]);
  });

  it("un plan de una sola modalidad no dice «0 de la otra»", () => {
    expect(beneficiosDe({ clasesReformer: 0, clasesMat: 1, caracteristicas: [] }, 40000)).toEqual([
      "1 clase de Mat",
      `${moneda(40000)} por clase`,
    ]);
  });
});

describe("pestaña que se abre al entrar", () => {
  const planes = [
    { nombre: "Origen", modalidad: "Mat" as const, destacado: false },
    { nombre: "Equilibrio", modalidad: "Reformer" as const, destacado: false },
    { nombre: "Fusión Esencial", modalidad: "Fusión" as const, destacado: true },
  ];

  it("la de su plan (viene a renovar), luego la del destacado", () => {
    expect(pestanaInicial(planes, "Equilibrio")).toBe("Reformer");
    expect(pestanaInicial(planes, null)).toBe("Fusión");
    // Un plan que ya no se vende no cuenta.
    expect(pestanaInicial(planes, "Plan retirado")).toBe("Fusión");
  });

  it("sin destacado, la primera modalidad con planes", () => {
    expect(pestanaInicial(planes.map((p) => ({ ...p, destacado: false })).slice(1), null)).toBe("Reformer");
    expect(pestanaInicial([], null)).toBe("Mat");
  });
});

describe("tarjeta de un plan a la venta", () => {
  const origen: PlanALaVenta = {
    id: "p1",
    nombre: "Origen",
    precio: 260000,
    precioLista: 260000,
    descuento: null,
    vigenciaDias: 30,
    modalidad: "Mat",
    clasesReformer: 0,
    clasesMat: 8,
    destacado: false,
    caracteristicas: [],
  };
  const texto = (enlace: string | null) => decodeURIComponent(enlace!.split("?text=")[1]);

  it("«8 de Reformer + 4 de Mat» para el mensaje", () => {
    expect(clasesDe({ clasesReformer: 8, clasesMat: 4 })).toBe("8 de Reformer + 4 de Mat");
    expect(clasesDe({ clasesReformer: 0, clasesMat: 8 })).toBe("8 de Mat");
  });

  it("en la portada no se sabe quién escribe: «Hola, me interesa…»", () => {
    const t = aTarjetaPlan(origen, { pctApertura: null, hastaCampana: null });
    expect(t.oferta).toBeNull();
    expect(t.actual).toBe(false);
    expect(texto(t.enlace)).toBe(`Hola, me interesa el plan Origen de Mat (8 de Mat, ${moneda(260000)}). ¿Me ayudas a activarlo?`);
  });

  it("en el área de cliente se presenta", () => {
    const t = aTarjetaPlan(origen, { pctApertura: null, hastaCampana: null, quien: "Ana (ana@x.co)" });
    expect(texto(t.enlace)).toMatch(/^Hola, soy Ana \(ana@x\.co\)\. Me interesa el plan Origen/);
  });

  it("la apertura manda sobre el descuento del plan y va sobre el precio de lista", () => {
    const rebajado = { ...origen, precio: 208000, descuento: { pct: 20, hasta: "2026-12-31" } };
    const t = aTarjetaPlan(rebajado, { pctApertura: 15, hastaCampana: "2026-12-15" });
    expect(t.oferta).toEqual({ pct: 15, hasta: "2026-12-15", nombre: "Apertura" });
    expect(t.precio).toBe(221000);
    expect(texto(t.enlace)).toContain("con el 15 % de apertura");
  });

  it("sin apertura, el descuento propio del plan", () => {
    const rebajado = { ...origen, precio: 208000, descuento: { pct: 20, hasta: null } };
    const t = aTarjetaPlan(rebajado, { pctApertura: null, hastaCampana: null });
    expect(t.oferta).toEqual({ pct: 20, hasta: null, nombre: "Precio especial" });
    expect(t.precio).toBe(208000);
    expect(t.precioLista).toBe(260000);
  });

  it("para comparar: las clases en corto y lo que sale cada una al precio de hoy", () => {
    const fusion = { ...origen, modalidad: "Fusión" as const, precio: 470000, precioLista: 470000, clasesReformer: 4, clasesMat: 4 };
    const t = aTarjetaPlan(fusion, { pctApertura: null, hastaCampana: null });
    expect(t.resumen).toBe("4 Reformer + 4 Mat");
    expect(t.porClase).toBe(58750);
    // Con la apertura, por clase sale con el precio rebajado.
    expect(aTarjetaPlan(origen, { pctApertura: 15, hastaCampana: null }).porClase).toBe(27625);
  });
});
