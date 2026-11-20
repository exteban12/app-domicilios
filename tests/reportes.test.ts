import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findMany: vi.fn(),
  count: vi.fn(),
  turnoFindMany: vi.fn(),
}));

vi.mock("@/backend/core/db", () => ({
  prisma: {
    domicilio: {
      findMany: mocks.findMany,
      count: mocks.count,
    },
    turno: {
      findMany: mocks.turnoFindMany,
    },
  },
}));

import { generarReporte } from "@/backend/modules/reportes/reportes.service";

describe("reportes", () => {
  beforeEach(() => {
    mocks.findMany.mockReset();
    mocks.count.mockReset();
    mocks.turnoFindMany.mockReset();
    mocks.count.mockResolvedValue(0);
    mocks.turnoFindMany.mockResolvedValue([]);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("agrupa por día local y no por UTC", async () => {
    // 18 nov 22:00 en Bogotá (UTC-5). Con toISOString() caería en el 19.
    mocks.findMany.mockResolvedValue([
      { id: 1, entregadoEn: new Date("2026-11-19T03:00:00Z"), turnoId: null },
      { id: 2, entregadoEn: new Date("2026-11-19T04:30:00Z"), turnoId: null },
    ]);

    const reporte = await generarReporte("custom", "2026-11-18", "2026-11-18");

    expect(reporte.timeZone).toBe("America/Bogota");
    expect(reporte.dias).toEqual([{ fecha: "2026-11-18", total: 2 }]);
    expect(reporte.porDia).toEqual({ "2026-11-18": 2 });
    expect(reporte.totals.entregados).toBe(2);
  });

  it("calcula el rango personalizado como día completo local", async () => {
    mocks.findMany.mockResolvedValue([]);

    const reporte = await generarReporte("custom", "2026-11-18", "2026-11-19");

    expect(reporte.from.toISOString()).toBe("2026-11-18T05:00:00.000Z");
    expect(reporte.to.toISOString()).toBe("2026-11-20T04:59:59.999Z");
  });

  it("semana = hoy y los 6 días anteriores en hora local", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-19T15:00:00Z")); // 19 nov 10:00 local
    mocks.findMany.mockResolvedValue([]);

    const reporte = await generarReporte("week", null, null);

    expect(reporte.from.toISOString()).toBe("2026-11-13T05:00:00.000Z");
    expect(reporte.to.toISOString()).toBe("2026-11-20T04:59:59.999Z");
  });

  it("rechaza un rango invertido", async () => {
    await expect(generarReporte("custom", "2026-12-01", "2026-11-01")).rejects.toThrow(
      "RANGO_INVALIDO",
    );
  });
});
