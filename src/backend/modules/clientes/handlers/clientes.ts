import { NextResponse } from "next/server";
import { firstError } from "@/backend/core/validation";
import { isAuthed } from "@/backend/modules/auth/auth.service";
import { buscarClienteQuerySchema } from "@/backend/modules/clientes/clientes.schemas";
import {
  findClienteByTelefono,
  listClientes,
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

  // Buscar/listar clientes es uso interno del panel (incluye direcciones y
  // teléfonos, así que no debe quedar expuesto al público).
  if ((telefono || q || all) && !(await isAuthed())) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  if (telefono) {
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
