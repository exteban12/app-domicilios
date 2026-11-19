import { NextResponse } from "next/server";
import { getClientIp, parseJsonBody } from "@/backend/core/http";
import { clearRateLimit, rateLimit, rateLimitResponse } from "@/backend/core/rate-limit";
import { firstError } from "@/backend/core/validation";
import { loginSchema } from "@/backend/modules/auth/auth.schemas";
import {
  isAuthConfigured,
  isValidPassword,
  makeToken,
  sessionCookieOptions,
} from "@/backend/modules/auth/auth.service";

export async function POST(req: Request) {
  const limitKey = `login:${getClientIp(req)}`;
  const limit = rateLimit(limitKey, 5, 60_000);
  if (!limit.allowed) return rateLimitResponse(limit.retryAfterMs);

  if (!isAuthConfigured()) {
    return NextResponse.json(
      { error: "El panel no está configurado correctamente. Revisa PANEL_PASSWORD y PANEL_SECRET." },
      { status: 500 },
    );
  }

  const body = await parseJsonBody(req, 2_000);
  if (!body.ok) return NextResponse.json({ error: body.error }, { status: body.status });

  const parsed = loginSchema.safeParse(body.data);
  if (!parsed.success) {
    return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  }

  if (!isValidPassword(parsed.data.password)) {
    return NextResponse.json({ error: "Contraseña incorrecta" }, { status: 401 });
  }

  clearRateLimit(limitKey);

  const res = NextResponse.json({ ok: true });
  const opts = sessionCookieOptions(req);
  res.cookies.set(opts.name, makeToken(), opts);
  return res;
}
