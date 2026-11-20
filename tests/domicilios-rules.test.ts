import { describe, expect, it } from "vitest";
import { puedeTransicionar, TRANSICIONES } from "@/backend/modules/domicilios/domicilios.rules";

describe("transiciones de domicilio", () => {
  it("permite confirmar o rechazar una solicitud pendiente", () => {
    expect(puedeTransicionar("pendiente", "confirmado")).toBe(true);
    expect(puedeTransicionar("pendiente", "cancelado")).toBe(true);
  });

  it("permite entregar o cancelar un domicilio confirmado", () => {
    expect(puedeTransicionar("confirmado", "entregado")).toBe(true);
    expect(puedeTransicionar("confirmado", "cancelado")).toBe(true);
  });

  it("no permite retroceder ni revivir estados finales", () => {
    expect(puedeTransicionar("confirmado", "pendiente")).toBe(false);
    expect(puedeTransicionar("entregado", "confirmado")).toBe(false);
    expect(puedeTransicionar("entregado", "cancelado")).toBe(false);
    expect(puedeTransicionar("cancelado", "confirmado")).toBe(false);
    expect(TRANSICIONES.entregado).toHaveLength(0);
    expect(TRANSICIONES.cancelado).toHaveLength(0);
  });

  it("trata el mismo estado como idempotente", () => {
    expect(puedeTransicionar("pendiente", "pendiente")).toBe(true);
    expect(puedeTransicionar("entregado", "entregado")).toBe(true);
  });
});
