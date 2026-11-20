import { NextResponse } from "next/server";
import { firstError } from "@/backend/core/validation";
import { isAuthed } from "@/backend/modules/auth/auth.service";
import { reporteQuerySchema } from "@/backend/modules/reportes/reportes.schemas";
import { generarReporte } from "@/backend/modules/reportes/reportes.service";

export async function GET(req: Request) {
  if (!(await isAuthed())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const parsed = reporteQuerySchema.safeParse({
    period: searchParams.get("period") || undefined,
    from: searchParams.get("from") || undefined,
    to: searchParams.get("to") || undefined,
  });

  if (!parsed.success) {
    return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  }

  try {
    const reporte = await generarReporte(
      parsed.data.period || "today",
      parsed.data.from || null,
      parsed.data.to || null,
    );
    return NextResponse.json(reporte);
  } catch (e: unknown) {
    if (e instanceof Error && e.message === "RANGO_INVALIDO") {
      return NextResponse.json({ error: "Rango de fechas inválido" }, { status: 400 });
    }
    return NextResponse.json({ error: "No se pudo generar el reporte" }, { status: 500 });
  }
}
