import { NextResponse } from "next/server";
import {
  getClienteActual,
  toClientePublico,
} from "@/backend/modules/cliente-auth/cliente-auth.service";

export async function GET() {
  const cliente = await getClienteActual();
  if (!cliente) return NextResponse.json({ cliente: null, autenticado: false });
  return NextResponse.json({ cliente: toClientePublico(cliente), autenticado: true });
}
