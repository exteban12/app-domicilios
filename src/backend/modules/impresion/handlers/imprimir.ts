import { NextResponse } from "next/server";
import { idParam } from "@/backend/core/validation";
import { isAuthed } from "@/backend/modules/auth/auth.service";
import { imprimirDomicilio } from "@/backend/modules/impresion/impresion.service";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await isAuthed())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { id } = await params;
  const parsed = idParam.safeParse(id);
  if (!parsed.success) {
    return NextResponse.json({ error: "Pedido inválido" }, { status: 400 });
  }

  const resultado = await imprimirDomicilio(parsed.data);
  if (!resultado.encontrado) {
    return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });
  }

  return NextResponse.json(resultado);
}
