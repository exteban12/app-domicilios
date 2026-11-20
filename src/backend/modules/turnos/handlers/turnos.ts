import { NextResponse } from "next/server";
import { isAuthed } from "@/backend/modules/auth/auth.service";
import { abrirTurno, getTurnoAbierto, getTurnosRecientes } from "@/backend/modules/turnos/turnos.service";

export async function GET() {
  if (!(await isAuthed())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const [abierto, recientes] = await Promise.all([getTurnoAbierto(), getTurnosRecientes()]);
  return NextResponse.json({ abierto, recientes });
}

export async function POST() {
  if (!(await isAuthed())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const turno = await abrirTurno();
  return NextResponse.json({ turno });
}
