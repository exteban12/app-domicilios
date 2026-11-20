import { describe, expect, it } from "vitest";
import {
  dateOnlyRange,
  endOfDay,
  formatDateKey,
  isValidDateOnly,
  startOfDay,
  startOfDayOffset,
  startOfMonth,
} from "@/backend/core/time";

const BOGOTA = "America/Bogota";

describe("time (America/Bogota, UTC-5)", () => {
  it("startOfDay usa medianoche local, no UTC", () => {
    const date = new Date("2026-11-19T03:00:00Z"); // 18 nov 22:00 en Bogotá
    expect(startOfDay(date, BOGOTA).toISOString()).toBe("2026-11-18T05:00:00.000Z");
  });

  it("endOfDay cierra el día local", () => {
    const date = new Date("2026-11-19T15:00:00Z");
    expect(endOfDay(date, BOGOTA).toISOString()).toBe("2026-11-20T04:59:59.999Z");
  });

  it("formatDateKey no adelanta los pedidos de la noche", () => {
    expect(formatDateKey(new Date("2026-11-19T03:00:00Z"), BOGOTA)).toBe("2026-11-18");
    expect(formatDateKey(new Date("2026-11-19T04:59:59Z"), BOGOTA)).toBe("2026-11-18");
    expect(formatDateKey(new Date("2026-11-19T05:00:00Z"), BOGOTA)).toBe("2026-11-19");
  });

  it("startOfDayOffset resta días en el calendario local", () => {
    const date = new Date("2026-11-19T15:00:00Z"); // 19 nov 10:00 local
    expect(startOfDayOffset(date, -6, BOGOTA).toISOString()).toBe("2026-11-13T05:00:00.000Z");
  });

  it("startOfMonth apunta al día 1 local", () => {
    const date = new Date("2026-11-19T15:00:00Z");
    expect(startOfMonth(date, BOGOTA).toISOString()).toBe("2026-11-01T05:00:00.000Z");
  });

  it("dateOnlyRange devuelve el día completo local", () => {
    const range = dateOnlyRange("2026-11-18", BOGOTA);
    expect(range?.from.toISOString()).toBe("2026-11-18T05:00:00.000Z");
    expect(range?.to.toISOString()).toBe("2026-11-19T04:59:59.999Z");
  });

  it("rechaza fechas imposibles", () => {
    expect(isValidDateOnly("2026-02-29")).toBe(false);
    expect(isValidDateOnly("2026-13-01")).toBe(false);
    expect(isValidDateOnly("19/11/2026")).toBe(false);
    expect(isValidDateOnly("2024-02-29")).toBe(true);
    expect(dateOnlyRange("2026-02-30", BOGOTA)).toBeNull();
  });
});
