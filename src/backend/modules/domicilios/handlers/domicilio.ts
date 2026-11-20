import { NextResponse } from "next/server";
import { parseJsonBody } from "@/backend/core/http";
import { idParam } from "@/backend/core/validation";
import { isAuthed } from "@/backend/modules/auth/auth.service";
import { cambiarEstadoDomicilioSchema } from "@/backend/modules/domicilios/domicilios.schemas";
import { cambiarEstadoDomicilio } from "@/backend/modules/domicilios/domicilios.service";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await isAuthed())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { id } = await params;
  const idParsed = idParam.safeParse(id);
  if (!idParsed.success) {
    return NextResponse.json({ error: "Domicilio inválido" }, { status: 400 });
  }

  const body = await parseJsonBody(req, 2_000);
  if (!body.ok) return NextResponse.json({ error: body.error }, { status: body.status });

  const parsed = cambiarEstadoDomicilioSchema.safeParse(body.data);
  if (!parsed.success) {
    return NextResponse.json({ error: "Estado inválido" }, { status: 400 });
  }

  try {
    const domicilio = await cambiarEstadoDomicilio(idParsed.data, parsed.data.estado);
    return NextResponse.json({ domicilio });
  } catch (e: unknown) {
    if (e instanceof Error && e.message === "TURNO_CERRADO") {
      return NextResponse.json({ error: "No hay turno abierto para confirmar" }, { status: 400 });
    }
    if (e instanceof Error && e.message === "NO_ENCONTRADO") {
      return NextResponse.json({ error: "Domicilio no encontrado" }, { status: 404 });
    }
    if (e instanceof Error && e.message === "TRANSICION_INVALIDA") {
      return NextResponse.json(
        { error: "Ese cambio de estado no está permitido" },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: "No se pudo actualizar" }, { status: 500 });
  }
}
