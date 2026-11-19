import { prisma } from "@/backend/core/db";

export function parseFechaNacimiento(value: unknown) {
  if (!value) return null;
  const s = String(value).trim();
  if (!s) return null;
  const d = new Date(`${s}T00:00:00`);
  return isNaN(d.getTime()) ? null : d;
}

export function findClienteByTelefono(telefono: string) {
  return prisma.cliente.findUnique({ where: { telefono } });
}

export function searchClientes(q: string) {
  return prisma.cliente.findMany({
    where: {
      OR: [
        { telefono: { contains: q } },
        { nombre: { contains: q } },
      ],
    },
    orderBy: { actualizadoEn: "desc" },
    take: 50,
  });
}

export function listClientes() {
  return prisma.cliente.findMany({ orderBy: { nombre: "asc" } });
}

export type ClienteConPedidoInput = {
  nombre: string;
  telefono: string;
  direccion: string;
  indicaciones: string | null;
  fechaNacimiento: Date;
  crearPedido: boolean;
  notaPedido: string | null;
};

export function guardarClienteConPedido(input: ClienteConPedidoInput) {
  const { nombre, telefono, direccion, indicaciones, fechaNacimiento, crearPedido, notaPedido } = input;

  return prisma.$transaction(async (tx) => {
    const cliente = await tx.cliente.upsert({
      where: { telefono },
      update: { nombre, direccion, indicaciones, fechaNacimiento },
      create: { nombre, telefono, direccion, indicaciones, fechaNacimiento },
    });

    let domicilio = null;
    if (crearPedido) {
      domicilio = await tx.domicilio.create({
        data: {
          clienteId: cliente.id,
          turnoId: null,
          numeroTurno: null,
          notaPedido,
          estado: "pendiente",
          confirmadoEn: null,
        },
      });
    }

    return { cliente, domicilio };
  });
}
