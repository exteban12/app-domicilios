import { afterEach, describe, expect, it, vi } from "vitest";
import { clearRateLimit, rateLimit } from "@/backend/core/rate-limit";

describe("rate limit en memoria", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("permite hasta el límite y bloquea el exceso", () => {
    const key = `test-${Math.random()}`;
    expect(rateLimit(key, 3, 60_000).allowed).toBe(true);
    expect(rateLimit(key, 3, 60_000).allowed).toBe(true);
    expect(rateLimit(key, 3, 60_000).allowed).toBe(true);

    const blocked = rateLimit(key, 3, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterMs).toBeGreaterThan(0);
  });

  it("reinicia al terminar la ventana", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    const key = `test-${Math.random()}`;

    expect(rateLimit(key, 1, 1_000).allowed).toBe(true);
    expect(rateLimit(key, 1, 1_000).allowed).toBe(false);

    vi.setSystemTime(new Date("2026-01-01T00:00:02Z"));
    expect(rateLimit(key, 1, 1_000).allowed).toBe(true);
  });

  it("clearRateLimit libera la clave tras un login correcto", () => {
    const key = `test-${Math.random()}`;
    rateLimit(key, 1, 60_000);
    rateLimit(key, 1, 60_000);

    clearRateLimit(key);
    expect(rateLimit(key, 1, 60_000).allowed).toBe(true);
  });
});
