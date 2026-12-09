import { describe, expect, it } from "vitest";
import type { ClaseParaCliente } from "./datos";
import {
  cancelable,
  diaInicial,
  diaInicialCambio,
  diasConOpciones,
  diasDeTira,
  esParaMi,
  estadoParaMi,
  modalidadesDe,
  textoEstado,
} from "./reservar";

// Domingo 8 de noviembre de 2026.
const HOY = "2026-11-08";
const COBERTURA = [{ inicio: "2026-11-15", vencimiento: "2026-12-14" }];

function clase(p: Partial<ClaseParaCliente> & { fecha: string }): ClaseParaCliente {
  return {
    id: `${p.fecha}-${p.horaInicio ?? "07:00"}-${p.tipo ?? "Reformer"}`,
    tipo: "Reformer",
    horaInicio: "07:00",
    horaFin: "07:50",
    instructora: "Ana",
    libres: 3,
    reservada: false,
    disponibles: 4,
    puestoEspera: null,
    ...p,
  };
}

describe("estado de una clase para el cliente", () => {
  const dia = "2026-11-16"; // su plan lo cubre

  it("lo suyo manda: reservada o en espera, aunque esté llena", () => {
    expect(estadoParaMi(clase({ fecha: dia, reservada: true, libres: 0 }), COBERTURA)).toBe("reservada");
    expect(estadoParaMi(clase({ fecha: dia, puestoEspera: 2, libres: 0 }), COBERTURA)).toBe("espera");
  });

  it("con cupo, plan y clases de esa modalidad, se puede reservar", () => {
    expect(estadoParaMi(clase({ fecha: dia }), COBERTURA)).toBe("disponible");
  });

  it("llena pero podría entrar: lista de espera; llena sin poder entrar: solo «Llena»", () => {
    expect(estadoParaMi(clase({ fecha: dia, libres: 0 }), COBERTURA)).toBe("llena-espera");
    expect(estadoParaMi(clase({ fecha: dia, libres: 0, disponibles: 0 }), COBERTURA)).toBe("llena");
    expect(estadoParaMi(clase({ fecha: "2026-11-10", libres: 0 }), COBERTURA)).toBe("llena");
  });

  it("el plan cubre el día de la CLASE, no hoy: antes del 15 nov no tiene plan", () => {
    expect(estadoParaMi(clase({ fecha: "2026-11-10" }), COBERTURA)).toBe("sin-plan");
  });

  it("sin clases de esa modalidad y privadas, con su porqué", () => {
    const sinMat = clase({ fecha: dia, tipo: "Mat", disponibles: 0 });
    expect(estadoParaMi(sinMat, COBERTURA)).toBe("sin-clases");
    expect(textoEstado("sin-clases", sinMat)).toBe("Sin clases de Mat");
    expect(estadoParaMi(clase({ fecha: dia, tipo: "Privada", disponibles: null }), COBERTURA)).toBe("privada");
  });

  it("los textos cuentan los cupos y el puesto", () => {
    expect(textoEstado("disponible", clase({ fecha: dia, libres: 1 }))).toBe("1 libre");
    expect(textoEstado("espera", clase({ fecha: dia, puestoEspera: 3 }))).toBe("En espera · 3.º");
  });
});

describe("plazo para cancelar", () => {
  it("cuenta los días: con 24 h, mañana a las 07:00 ya no se cancela hoy a las 08:00", () => {
    const manana = { fecha: "2026-11-09", horaInicio: "07:00" };
    expect(cancelable(manana, HOY, 8 * 60, 24)).toBe(false);
    expect(cancelable(manana, HOY, 6 * 60, 24)).toBe(true);
    expect(cancelable({ fecha: HOY, horaInicio: "18:00" }, HOY, 16 * 60, 2)).toBe(false);
  });
});

describe("tira de días y qué clases se enseñan", () => {
  it("catorce días desde hoy, cruzando de mes", () => {
    const dias = diasDeTira("2026-11-25");
    expect(dias).toHaveLength(14);
    expect(dias[0]).toBe("2026-11-25");
    expect(dias[13]).toBe("2026-12-08");
  });

  it("las modalidades son las que traen clases: un plan de Mat no trae Reformer", () => {
    expect(
      modalidadesDe([
        { tipo: "Reformer", quedan: 0, total: 0 },
        { tipo: "Mat", quedan: 3, total: 8 },
      ]),
    ).toEqual(["Mat"]);
  });

  it("de entrada, lo suyo y su modalidad en días con plan, aunque esté llena o sin clases", () => {
    const mat = ["Mat"] as const;
    const dia = "2026-11-16";
    expect(esParaMi(clase({ fecha: dia, tipo: "Mat", libres: 0 }), COBERTURA, [...mat])).toBe(true);
    expect(esParaMi(clase({ fecha: dia, tipo: "Mat", disponibles: 0 }), COBERTURA, [...mat])).toBe(true);
    expect(esParaMi(clase({ fecha: dia, tipo: "Reformer" }), COBERTURA, [...mat])).toBe(false);
    expect(esParaMi(clase({ fecha: dia, tipo: "Privada", disponibles: null }), COBERTURA, [...mat])).toBe(false);
    // Su plan no cubre el día 10: no se enseña…
    expect(esParaMi(clase({ fecha: "2026-11-10", tipo: "Mat" }), COBERTURA, [...mat])).toBe(false);
    // …salvo que sea suya o esté esperando.
    expect(esParaMi(clase({ fecha: "2026-11-10", tipo: "Reformer", reservada: true }), COBERTURA, [...mat])).toBe(true);
    expect(esParaMi(clase({ fecha: dia, tipo: "Reformer", puestoEspera: 1 }), COBERTURA, [...mat])).toBe(true);
  });

  it("abre hoy si hoy hay algo suyo o reservable; si no, el primer día que lo tenga", () => {
    const agenda = [clase({ fecha: "2026-11-10" }), clase({ fecha: "2026-11-16" })];
    expect(diaInicial(HOY, agenda, COBERTURA)).toBe("2026-11-16");
    // Hoy hay clase, pero su plan aún no la cubre: no abre en hoy.
    expect(diaInicial(HOY, [clase({ fecha: HOY }), ...agenda], COBERTURA)).toBe("2026-11-16");
    expect(diaInicial(HOY, [clase({ fecha: HOY, reservada: true }), ...agenda], COBERTURA)).toBe(HOY);
    expect(diaInicial(HOY, [], COBERTURA)).toBe(HOY);
  });
});

describe("cambiar una reserva: primero el día, luego la hora", () => {
  const reserva = clase({ fecha: "2026-11-16", horaInicio: "07:00", reservada: true });

  it("los días con alguna clase a la que cambiar, en orden y con cuántas hay", () => {
    const destinos = [
      clase({ fecha: "2026-11-18", horaInicio: "09:00" }),
      clase({ fecha: "2026-11-16", horaInicio: "08:00" }),
      clase({ fecha: "2026-11-18", horaInicio: "07:00" }),
    ];
    expect(diasConOpciones(destinos)).toEqual({
      dias: ["2026-11-16", "2026-11-18"],
      porDia: { "2026-11-16": 1, "2026-11-18": 2 },
    });
  });

  it("abre en el día de la reserva si ese día hay otra hora; si no, en el primero que tenga", () => {
    const mismoDia = clase({ fecha: "2026-11-16", horaInicio: "08:00" });
    const otroDia = clase({ fecha: "2026-11-17" });
    expect(diaInicialCambio(reserva, [otroDia, mismoDia])).toBe("2026-11-16");
    expect(diaInicialCambio(reserva, [otroDia])).toBe("2026-11-17");
    expect(diaInicialCambio(reserva, [])).toBeNull();
  });
});
