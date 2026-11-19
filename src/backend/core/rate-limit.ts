import { NextResponse } from "next/server";

type Bucket = { count: number; resetAt: number };

const globalForRateLimit = globalThis as unknown as {
  __rateLimitBuckets?: Map<string, Bucket>;
};

const buckets = globalForRateLimit.__rateLimitBuckets ?? new Map<string, Bucket>();

if (process.env.NODE_ENV !== "production") {
  globalForRateLimit.__rateLimitBuckets = buckets;
}

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterMs: number;
};

/**
 * Limitador en memoria (ventana fija). Sirve para un despliegue de un solo
 * proceso. Si la app corre en varias instancias/serverless, hay que moverlo a
 * un almacén compartido (Redis/Upstash).
 */
export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  let bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(key, bucket);
  }

  bucket.count += 1;

  // Limpieza oportunista para que el Map no crezca sin control.
  if (buckets.size > 10_000) {
    buckets.forEach((value, k) => {
      if (value.resetAt <= now) buckets.delete(k);
    });
  }

  return {
    allowed: bucket.count <= limit,
    remaining: Math.max(0, limit - bucket.count),
    retryAfterMs: Math.max(0, bucket.resetAt - now),
  };
}

export function clearRateLimit(key: string) {
  buckets.delete(key);
}

export function rateLimitResponse(retryAfterMs: number) {
  const retryAfter = Math.max(1, Math.ceil(retryAfterMs / 1000));
  return NextResponse.json(
    { error: "Demasiados intentos. Espera un momento e intenta de nuevo." },
    { status: 429, headers: { "Retry-After": String(retryAfter) } },
  );
}
