import { NextResponse } from "next/server";
import { getClientIp, parseJsonBody } from "@/backend/core/http";
import { rateLimit, rateLimitResponse } from "@/backend/core/rate-limit";
import { firstError } from "@/backend/core/validation";
import { isAuthed } from "@/backend/modules/auth/auth.service";
import {
  buscarClienteQuerySchema,
  crearClienteSchema,
} from "@/backend/modules/clientes/clientes.schemas";
import {
  findClienteByTelefono,
  guardarClienteConPedido,
  listClientes,
  parseFechaNacimiento,
  searchClientes,
} from "@/backend/modules/clientes/clientes.service";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const parsed = buscarClienteQuerySchema.safeParse({
    telefono: searchParams.get("telefono")?.trim() || undefined,
    q: searchParams.get("q")?.trim() || undefined,
    all: searchParams.get("all") || undefined,
  });

  if (!parsed.success) {
    return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  }

  const { telefono, q, all } = parsed.data;

  // Buscar/listar clientes es uso interno del panel.
  if ((q || all) && !(await isAuthed())) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  if (telefono) {
    // Búsqueda pública del registro: se mantiene, pero con límite por IP.
    const limit = rateLimit(`clientes:get:${getClientIp(req)}`, 30, 60_000);
    if (!limit.allowed) return rateLimitResponse(limit.retryAfterMs);
    return NextResponse.json({ cliente: await findClienteByTelefono(telefono) });
  }
  if (q) {
    return NextResponse.json({ clientes: await searchClientes(q) });
  }
  if (all) {
    return NextResponse.json({ clientes: await listClientes() });
  }
  return NextResponse.json({ clientes: [] });
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const ipLimit = rateLimit(`clientes:post:ip:${ip}`, 10, 60_000);
  if (!ipLimit.allowed) return rateLimitResponse(ipLimit.retryAfterMs);

  const body = await parseJsonBody(req);
  if (!body.ok) return NextResponse.json({ error: body.error }, { status: body.status });

  const parsed = crearClienteSchema.safeParse(body.data);
  if (!parsed.success) {
    return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  }

  const { nombre, telefono, direccion, indicaciones, fechaNacimiento, crearPedido, notaPedido } =
    parsed.data;

  // Además del límite por IP, se limita por teléfono para frenar el spam.
  const phoneKey = telefono.replace(/\D/g, "");
  const phoneLimit = rateLimit(`clientes:post:tel:${phoneKey}`, 3, 10 * 60_000);
  if (!phoneLimit.allowed) return rateLimitResponse(phoneLimit.retryAfterMs);

  const fecha = parseFechaNacimiento(fechaNacimiento);
  if (!fecha) {
    return NextResponse.json({ error: "Fecha de nacimiento inválida" }, { status: 400 });
  }

  const result = await guardarClienteConPedido({
    nombre,
    telefono,
    direccion,
    indicaciones: indicaciones ?? null,
    fechaNacimiento: fecha,
    crearPedido: crearPedido !== false,
    notaPedido: notaPedido ?? null,
  });

  return NextResponse.json(result);
}
