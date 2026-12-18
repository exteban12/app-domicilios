import { NextResponse } from "next/server";
import { getClientIp, parseJsonBody } from "@/backend/core/http";
import { rateLimit, rateLimitResponse } from "@/backend/core/rate-limit";
import { firstError } from "@/backend/core/validation";
import { prisma } from "@/backend/core/db";
import { hashPassword, toClientePublico } from "@/backend/modules/cliente-auth/cliente-auth.service";
import { registroClienteSchema } from "@/backend/modules/cliente-auth/cliente-auth.schemas";
import { parseFechaNacimiento } from "@/backend/modules/clientes/clientes.service";

export async function POST(req: Request) {
  const body = await parseJsonBody(req, 4_000);
  if (!body.ok) return NextResponse.json({ error: body.error }, { status: body.status });

  const parsed = registroClienteSchema.safeParse(body.data);
  if (!parsed.success) {
    return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  }

  const { nombre, telefono, password, direccion, indicaciones, fechaNacimiento } = parsed.data;

  const ip = getClientIp(req);
  const ipLimit = rateLimit(`cliente:registro:ip:${ip}`, 10, 60_000);
  if (!ipLimit.allowed) return rateLimitResponse(ipLimit.retryAfterMs);

  const phoneKey = telefono.replace(/\D/g, "");
  const phoneLimit = rateLimit(`cliente:registro:tel:${phoneKey}`, 5, 10 * 60_000);
  if (!phoneLimit.allowed) return rateLimitResponse(phoneLimit.retryAfterMs);

  const fecha = parseFechaNacimiento(fechaNacimiento);
  if (!fecha) {
    return NextResponse.json({ error: "Fecha de nacimiento inválida" }, { status: 400 });
  }

  const existente = await prisma.cliente.findUnique({ where: { telefono } });

  if (existente?.passwordHash) {
    return NextResponse.json(
      {
        error: "Este teléfono ya tiene una cuenta. Inicia sesión con tu contraseña.",
        code: "CUENTA_EXISTE",
      },
      { status: 409 },
    );
  }

  const datos = {
    nombre,
    direccion,
    indicaciones: indicaciones ?? null,
    fechaNacimiento: fecha,
    passwordHash: hashPassword(password),
  };

  try {
    // Si el teléfono ya existía de la versión anterior (sin contraseña), se
    // actualiza y se le asigna la contraseña para que pueda entrar al menú.
    const cliente = existente
      ? await prisma.cliente.update({ where: { id: existente.id }, data: datos })
      : await prisma.cliente.create({ data: { ...datos, telefono } });

    return NextResponse.json({ ok: true, cliente: toClientePublico(cliente) }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "No se pudo crear la cuenta. Intenta de nuevo." },
      { status: 500 },
    );
  }
}
