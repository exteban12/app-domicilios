import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  isAuthConfigured,
  isValidPassword,
  makeToken,
  verifyToken,
} from "@/backend/modules/auth/auth.service";

const PASSWORD = "clave-de-prueba-larga";
const SECRET = "secreto-de-prueba-con-32-caracteres!!";

describe("auth.service", () => {
  beforeEach(() => {
    process.env.PANEL_PASSWORD = PASSWORD;
    process.env.PANEL_SECRET = SECRET;
  });

  afterEach(() => {
    vi.useRealTimers();
    delete process.env.PANEL_PASSWORD;
    delete process.env.PANEL_SECRET;
  });

  it("firma y verifica un token vigente", () => {
    const token = makeToken();
    expect(token).toMatch(/^[^.]+\./);
    expect(verifyToken(token)).toBe(true);
  });

  it("rechaza un token manipulado", () => {
    const token = makeToken();
    expect(verifyToken(`${token.slice(0, -2)}xx`)).toBe(false);
    expect(verifyToken("no-es-un-token")).toBe(false);
    expect(verifyToken(null)).toBe(false);
    expect(verifyToken(undefined)).toBe(false);
  });

  it("expira a las 12 horas aunque la cookie siga viva", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    const token = makeToken();

    vi.setSystemTime(new Date("2026-01-01T11:59:59Z"));
    expect(verifyToken(token)).toBe(true);

    vi.setSystemTime(new Date("2026-01-01T12:00:01Z"));
    expect(verifyToken(token)).toBe(false);
  });

  it("falla cerrado si falta el secreto o es muy corto", () => {
    delete process.env.PANEL_SECRET;
    expect(isAuthConfigured()).toBe(false);

    process.env.PANEL_SECRET = "corto";
    expect(isAuthConfigured()).toBe(false);

    process.env.PANEL_SECRET = SECRET;
    expect(isAuthConfigured()).toBe(true);
  });

  it("rechaza contraseñas débiles o por defecto", () => {
    process.env.PANEL_PASSWORD = "admin123";
    expect(isAuthConfigured()).toBe(false);

    process.env.PANEL_PASSWORD = "corta";
    expect(isAuthConfigured()).toBe(false);

    process.env.PANEL_PASSWORD = "ab12cd";
    expect(isAuthConfigured()).toBe(true);

    process.env.PANEL_PASSWORD = PASSWORD;
    expect(isAuthConfigured()).toBe(true);
  });

  it("compara la contraseña sin aceptar variantes", () => {
    expect(isValidPassword(PASSWORD)).toBe(true);
    expect(isValidPassword(`${PASSWORD} `)).toBe(false);
    expect(isValidPassword("otra")).toBe(false);
  });
});
