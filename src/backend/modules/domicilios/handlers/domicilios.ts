import { NextResponse } from "next/server";
import { parseJsonBody } from "@/backend/core/http";
import { firstError } from "@/backend/core/validation";
import { isAuthed } from "@/backend/modules/auth/auth.service";
import { crearDomicilioSchema } from "@/backend/modules/domicilios/domicilios.schemas";
import {
  crearDomicilioConfirmado,
  listDomiciliosPendientes,
  listDomiciliosPorTurno,
} from "@/backend/modules/domicilios/domicilios.service";

export async function GET(req: Request) {
  if (!(await isAuthed())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { searchParams } = new URL(req.url);

  if (searchParams.get("pendientes") === "1") {
    return NextResponse.json({ domicilios: await listDomiciliosPendientes() });
  }

  const turnoIdParam = searchParams.get("turnoId");
  if (!turnoIdParam) return NextResponse.json({ domicilios: [] });

  const turnoId = Number(turnoIdParam);
  if (!Number.isInteger(turnoId) || turnoId <= 0) {
    return NextResponse.json({ error: "turnoId inválido" }, { status: 400 });
  }

  return NextResponse.json({ domicilios: await listDomiciliosPorTurno(turnoId) });
}

export async function POST(req: Request) {
  if (!(await isAuthed())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const body = await parseJsonBody(req, 5_000);
  if (!body.ok) return NextResponse.json({ error: body.error }, { status: body.status });

  const parsed = crearDomicilioSchema.safeParse(body.data);
  if (!parsed.success) {
    return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  }

  try {
    const domicilio = await crearDomicilioConfirmado({
      clienteId: parsed.data.clienteId,
      turnoId: parsed.data.turnoId,
      notaPedido: parsed.data.notaPedido ?? null,
    });
    return NextResponse.json({ domicilio });
  } catch (e: unknown) {
    if (e instanceof Error && e.message === "TURNO_CERRADO") {
      return NextResponse.json({ error: "El turno no está abierto" }, { status: 400 });
    }
    if (e instanceof Error && e.message === "CLIENTE_NO_ENCONTRADO") {
      return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });
    }
    return NextResponse.json({ error: "No se pudo registrar el domicilio" }, { status: 500 });
  }
}
