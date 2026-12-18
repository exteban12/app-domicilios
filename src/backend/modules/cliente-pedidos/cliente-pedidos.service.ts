import { prisma } from "@/backend/core/db";
import { APP_TIME_ZONE } from "@/backend/core/time";
import { clientePublicoSelect } from "@/backend/modules/clientes/cliente-select";
import { calcularCostoDomicilio } from "@/shared/domicilio-tarifas";
import { MENU_INDEX } from "@/shared/menu";

export type ItemPedidoInput = {
  id: string;
  cantidad: number;
  notas?: string | null;
};

export type CrearPedidoInput = {
  items: ItemPedidoInput[];
  especificaciones?: string | null;
};

export class PedidoInvalidoError extends Error {}

export async function crearPedidoCliente(clienteId: number, input: CrearPedidoInput) {
  const cliente = await prisma.cliente.findUnique({ where: { id: clienteId } });
  if (!cliente) throw new PedidoInvalidoError("CLIENTE_NO_ENCONTRADO");

  const lineas = input.items.map((item) => {
    const encontrado = MENU_INDEX.get(item.id);
    if (!encontrado) throw new PedidoInvalidoError("PRODUCTO_INVALIDO");

    return {
      nombre: encontrado.item.nombre,
      categoria: encontrado.categoria,
      precio: encontrado.item.precio,
      cantidad: item.cantidad,
      notas: item.notas?.trim() || null,
    };
  });

  const subtotal = lineas.reduce((sum, linea) => sum + linea.precio * linea.cantidad, 0);
  const fechaPedido = new Date();
  const costo = calcularCostoDomicilio({
    direccion: cliente.direccion,
    indicaciones: cliente.indicaciones,
    fecha: fechaPedido,
    timeZone: APP_TIME_ZONE,
  });
  const total = subtotal + costo.tarifa;

  return prisma.domicilio.create({
    data: {
      clienteId,
      estado: "pendiente",
      especificaciones: input.especificaciones?.trim() || null,
      // Snapshot de la dirección registrada, para que el pedido no cambie si
      // el cliente actualiza sus datos después.
      direccionEntrega: cliente.direccion,
      indicacionesEntrega: cliente.indicaciones,
      barrioEntrega: costo.barrio,
      costoDomicilio: costo.tarifa,
      total,
      creadoEn: fechaPedido,
      items: { create: lineas },
    },
    include: { cliente: { select: clientePublicoSelect }, items: true },
  });
}

export function listPedidosCliente(clienteId: number) {
  return prisma.domicilio.findMany({
    where: { clienteId },
    include: { items: true, cliente: { select: clientePublicoSelect } },
    orderBy: { creadoEn: "desc" },
    take: 30,
  });
}
