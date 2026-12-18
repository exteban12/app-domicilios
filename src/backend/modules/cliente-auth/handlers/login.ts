import { NextResponse } from "next/server";
import { getClientIp, parseJsonBody } from "@/backend/core/http";
import { clearRateLimit, rateLimit, rateLimitResponse } from "@/backend/core/rate-limit";
import { firstError } from "@/backend/core/validation";
import { prisma } from "@/backend/core/db";
import {
  clienteCookieOptions,
  makeClienteToken,
  toClientePublico,
  verifyPassword,
} from "@/backend/modules/cliente-auth/cliente-auth.service";
import { loginClienteSchema } from "@/backend/modules/cliente-auth/cliente-auth.schemas";

export async function POST(req: Request) {
  const body = await parseJsonBody(req, 2_000);
  if (!body.ok) return NextResponse.json({ error: body.error }, { status: body.status });

  const parsed = loginClienteSchema.safeParse(body.data);
  if (!parsed.success) {
    return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  }

  const { telefono, password } = parsed.data;
  const ip = getClientIp(req);
  const limitKey = `cliente:login:${ip}`;
  const limit = rateLimit(limitKey, 10, 60_000);
  if (!limit.allowed) return rateLimitResponse(limit.retryAfterMs);

  const cliente = await prisma.cliente.findUnique({ where: { telefono } });

  if (!cliente) {
    return NextResponse.json({ error: "Teléfono o contraseña incorrectos" }, { status: 401 });
  }
  if (!cliente.passwordHash) {
    return NextResponse.json(
      {
        error: "Este teléfono aún no tiene contraseña. Completa el registro para crear tu cuenta.",
        code: "SIN_PASSWORD",
      },
      { status: 401 },
    );
  }
  if (!verifyPassword(password, cliente.passwordHash)) {
    return NextResponse.json({ error: "Teléfono o contraseña incorrectos" }, { status: 401 });
  }

  clearRateLimit(limitKey);

  const res = NextResponse.json({ ok: true, cliente: toClientePublico(cliente) });
  const opts = clienteCookieOptions(req);
  res.cookies.set(opts.name, makeClienteToken(cliente.id), opts);
  return res;
}
