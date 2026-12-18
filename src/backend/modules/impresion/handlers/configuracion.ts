import { NextResponse } from "next/server";
import { parseJsonBody } from "@/backend/core/http";
import { firstError } from "@/backend/core/validation";
import { isAuthed } from "@/backend/modules/auth/auth.service";
import { configImpresoraSchema } from "@/backend/modules/impresion/impresion.schemas";
import {
  getImpresoraConfig,
  guardarImpresoraConfig,
} from "@/backend/modules/impresion/impresion.service";

export async function GET() {
  if (!(await isAuthed())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  return NextResponse.json({ config: await getImpresoraConfig() });
}

export async function PUT(req: Request) {
  if (!(await isAuthed())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const body = await parseJsonBody(req, 4_000);
  if (!body.ok) return NextResponse.json({ error: body.error }, { status: body.status });

  const parsed = configImpresoraSchema.safeParse(body.data);
  if (!parsed.success) {
    return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  }

  const config = await guardarImpresoraConfig(parsed.data);
  return NextResponse.json({ ok: true, config });
}
