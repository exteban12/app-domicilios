import { NextResponse } from "next/server";
import { getClientIp, parseJsonBody } from "@/backend/core/http";
import { rateLimit, rateLimitResponse } from "@/backend/core/rate-limit";
import { firstError } from "@/backend/core/validation";
import { getClienteActual } from "@/backend/modules/cliente-auth/cliente-auth.service";
import { crearPedidoClienteSchema } from "@/backend/modules/cliente-pedidos/cliente-pedidos.schemas";
import {
  PedidoInvalidoError,
  crearPedidoCliente,
  listPedidosCliente,
} from "@/backend/modules/cliente-pedidos/cliente-pedidos.service";

const MENSAJES: Record<string, string> = {
  CLIENTE_NO_ENCONTRADO: "Tu cuenta no existe. Vuelve a iniciar sesión.",
  PRODUCTO_INVALIDO: "Uno de los productos ya no está disponible. Recarga el menú.",
};

export async function GET() {
  const cliente = await getClienteActual();
  if (!cliente) {
    return NextResponse.json({ error: "Inicia sesión para ver tus pedidos" }, { status: 401 });
  }
  return NextResponse.json({ pedidos: await listPedidosCliente(cliente.id) });
}

export async function POST(req: Request) {
  const cliente = await getClienteActual();
  if (!cliente) {
    return NextResponse.json({ error: "Inicia sesión para enviar tu pedido" }, { status: 401 });
  }

  const limit = rateLimit(`cliente:pedido:${cliente.id}:${getClientIp(req)}`, 10, 10 * 60_000);
  if (!limit.allowed) return rateLimitResponse(limit.retryAfterMs);

  const body = await parseJsonBody(req, 20_000);
  if (!body.ok) return NextResponse.json({ error: body.error }, { status: body.status });

  const parsed = crearPedidoClienteSchema.safeParse(body.data);
  if (!parsed.success) {
    return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  }

  try {
    const domicilio = await crearPedidoCliente(cliente.id, parsed.data);
    return NextResponse.json({ ok: true, domicilio }, { status: 201 });
  } catch (error) {
    if (error instanceof PedidoInvalidoError) {
      return NextResponse.json(
        { error: MENSAJES[error.message] || "Pedido inválido" },
        { status: 400 },
      );
    }
    return NextResponse.json({ error: "No se pudo enviar el pedido" }, { status: 500 });
  }
}
