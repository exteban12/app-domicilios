import { NextResponse } from "next/server";
import { idParam } from "@/backend/core/validation";
import { isAuthed } from "@/backend/modules/auth/auth.service";
import { cerrarTurno } from "@/backend/modules/turnos/turnos.service";

export async function POST(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await isAuthed())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { id } = await params;
  const idParsed = idParam.safeParse(id);
  if (!idParsed.success) {
    return NextResponse.json({ error: "Turno inválido" }, { status: 400 });
  }

  try {
    const turno = await cerrarTurno(idParsed.data);
    return NextResponse.json({ turno });
  } catch {
    return NextResponse.json({ error: "Turno no encontrado" }, { status: 404 });
  }
}
