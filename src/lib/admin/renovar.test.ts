import { describe, expect, it } from "vitest";
import { empiezaSugerido, inicioDeMembresia, tienePlanVivo } from "./renovar";

const HOY = "2026-12-14";

describe("empiezaSugerido", () => {
  it("sin plan, hoy", () => {
    expect(empiezaSugerido("", 0, HOY)).toBe("hoy");
  });
  // El caso que lo pidió: compró 1 clase, la gastó y compró el paquete; el
  // paquete se quedó en cola y no podía reservar.
  it("con el plan vivo pero sin clases, hoy", () => {
    expect(empiezaSugerido("2027-01-10", 0, HOY)).toBe("hoy");
  });
  it("con clases que le quedan, al acabar el actual (no pierde días)", () => {
    expect(empiezaSugerido("2027-01-10", 2, HOY)).toBe("al_acabar");
  });
  it("con el plan vencido, hoy aunque el saldo diga otra cosa", () => {
    expect(empiezaSugerido("2026-12-13", 3, HOY)).toBe("hoy");
  });
});

describe("tienePlanVivo", () => {
  it("vence hoy: todavía vale hoy", () => {
    expect(tienePlanVivo(HOY, HOY)).toBe(true);
  });
  it("venció ayer: no", () => {
    expect(tienePlanVivo("2026-12-13", HOY)).toBe(false);
  });
});

describe("inicioDeMembresia", () => {
  it("hoy es hoy, tenga o no otro plan", () => {
    expect(inicioDeMembresia("hoy", "2027-01-10", HOY)).toBe(HOY);
  });
  it("al acabar: el día después del vencimiento", () => {
    expect(inicioDeMembresia("al_acabar", "2027-01-10", HOY)).toBe("2027-01-11");
  });
  it("al acabar un plan que ya venció: hoy", () => {
    expect(inicioDeMembresia("al_acabar", "2026-12-01", HOY)).toBe(HOY);
  });
  it("al acabar sin ningún plan: hoy", () => {
    expect(inicioDeMembresia("al_acabar", "", HOY)).toBe(HOY);
  });
});
