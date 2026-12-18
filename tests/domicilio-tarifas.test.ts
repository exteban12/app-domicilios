import { describe, expect, it } from "vitest";
import {
  calcularCostoDomicilio,
  detectarBarrio,
  normalizarTexto,
} from "@/shared/domicilio-tarifas";

// 2026-12-18T03:30Z = 10:30 p. m. en Colombia (UTC-5).
const NOCTURNA = new Date("2026-12-18T03:30:00.000Z");
// 2026-12-18T02:59Z = 9:59 p. m. en Colombia (UTC-5).
const DIURNA = new Date("2026-12-18T02:59:00.000Z");

describe("tarifas de domicilio por barrio", () => {
  it("detecta barrios de zona 1 y 2 aunque cambien tildes, mayúsculas o el campo", () => {
    expect(detectarBarrio("Calle 20 #12-34, Barrio Sur")?.nombre).toBe("Sur");
    expect(detectarBarrio("carrera 18#14-11", "Barrio San Martin")?.nombre).toBe("San Martín");
    expect(detectarBarrio("Cristo Prado")?.nombre).toBe("Cristo Prado");
    expect(detectarBarrio("Barrio Montecarlos")?.nombre).toBe("Monte Carlos");
    expect(detectarBarrio("calle 1")).toBeNull();
  });

  it("calcula la tarifa base según el barrio", () => {
    const zona1 = calcularCostoDomicilio({
      direccion: "Calle 1",
      indicaciones: "barrio san martin",
      fecha: DIURNA,
      timeZone: "America/Bogota",
    });
    expect(zona1).toMatchObject({
      barrio: "San Martín",
      zona: "zona1",
      tarifaBase: 3000,
      tarifa: 3000,
      nocturna: false,
    });

    const zona2 = calcularCostoDomicilio({
      direccion: "Calle 20 #12-34, Barrio Sur",
      fecha: DIURNA,
      timeZone: "America/Bogota",
    });
    expect(zona2).toMatchObject({
      barrio: "Sur",
      zona: "zona2",
      tarifaBase: 4000,
      tarifa: 4000,
      nocturna: false,
    });
  });

  it("aplica la tarifa nocturna de $5.000 desde las 10:00 p. m.", () => {
    const antes = calcularCostoDomicilio({
      direccion: "Barrio Florida",
      fecha: DIURNA,
      timeZone: "America/Bogota",
    });
    const despues = calcularCostoDomicilio({
      direccion: "Barrio Florida",
      fecha: NOCTURNA,
      timeZone: "America/Bogota",
    });
    expect(antes.tarifa).toBe(3000);
    expect(despues).toMatchObject({
      barrio: "Florida",
      tarifaBase: 3000,
      tarifa: 5000,
      nocturna: true,
    });
  });

  it("usa la tarifa general de $4.000 cuando no reconoce el barrio", () => {
    const resultado = calcularCostoDomicilio({
      direccion: "Calle 1",
      fecha: DIURNA,
      timeZone: "America/Bogota",
    });
    expect(resultado).toMatchObject({
      barrio: null,
      zona: "sin_zona",
      tarifaBase: 4000,
      tarifa: 4000,
      nocturna: false,
    });
  });

  it("normaliza tildes, signos y espacios", () => {
    expect(normalizarTexto("  Barrio  SAN   Martín #1 ")).toBe("barrio san martin 1");
  });
});
