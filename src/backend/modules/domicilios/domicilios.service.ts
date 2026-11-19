import { prisma } from "@/backend/core/db";

export function listDomiciliosPendientes() {
  return prisma.domicilio.findMany({
    where: { estado: "pendiente" },
    include: { cliente: true },
    orderBy: { creadoEn: "desc" },
  });
}

export function listDomiciliosPorTurno(turnoId: number) {
  return prisma.domicilio.findMany({
    where: { turnoId, estado: { not: "pendiente" } },
    include: { cliente: true },
    orderBy: [{ numeroTurno: "asc" }, { creadoEn: "asc" }],
  });
}

export type NuevoDomicilioInput = {
  clienteId: number;
  turnoId: number;
  notaPedido: string | null;
};

export function crearDomicilioConfirmado(input: NuevoDomicilioInput) {
  const { clienteId, turnoId, notaPedido } = input;

  return prisma.$transaction(async (tx) => {
    const turno = await tx.turno.findUnique({ where: { id: turnoId } });
    if (!turno || turno.estado !== "abierto") throw new Error("TURNO_CERRADO");

    const updated = await tx.turno.update({
      where: { id: turnoId },
      data: { ultimoNumero: { increment: 1 } },
    });

    return tx.domicilio.create({
      data: {
        clienteId,
        turnoId,
        numeroTurno: updated.ultimoNumero,
        notaPedido,
        estado: "confirmado",
        confirmadoEn: new Date(),
      },
      include: { cliente: true },
    });
  });
}

export function cambiarEstadoDomicilio(id: number, estado: string) {
  if (estado === "confirmado") {
    return prisma.$transaction(async (tx) => {
      const actual = await tx.domicilio.findUnique({ where: { id } });
      if (!actual) throw new Error("NO_ENCONTRADO");

      if (actual.estado === "pendiente") {
        const turno = await tx.turno.findFirst({
          where: { estado: "abierto" },
          orderBy: { inicioEn: "desc" },
        });
        if (!turno) throw new Error("TURNO_CERRADO");

        const updated = await tx.turno.update({
          where: { id: turno.id },
          data: { ultimoNumero: { increment: 1 } },
        });

        return tx.domicilio.update({
          where: { id },
          data: {
            estado: "confirmado",
            turnoId: turno.id,
            numeroTurno: updated.ultimoNumero,
            confirmadoEn: new Date(),
          },
          include: { cliente: true },
        });
      }

      return tx.domicilio.update({
        where: { id },
        data: { estado: "confirmado", confirmadoEn: actual.confirmadoEn || new Date() },
        include: { cliente: true },
      });
    });
  }

  const data: { estado: string; entregadoEn?: Date | null } = { estado };
  if (estado === "entregado") data.entregadoEn = new Date();
  if (estado !== "entregado") data.entregadoEn = null;

  return prisma.domicilio.update({ where: { id }, data, include: { cliente: true } });
}
