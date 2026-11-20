import { prisma } from "@/backend/core/db";
import { puedeTransicionar } from "@/backend/modules/domicilios/domicilios.rules";
import type { EstadoDomicilio } from "@/shared/types";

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

export function cambiarEstadoDomicilio(id: number, estado: EstadoDomicilio) {
  return prisma.$transaction(async (tx) => {
    const actual = await tx.domicilio.findUnique({ where: { id } });
    if (!actual) throw new Error("NO_ENCONTRADO");

    const estadoActual = actual.estado as EstadoDomicilio;

    // Idempotente: repetir la misma acción (doble clic, reintento de red) no
    // debe reasignar número ni mover fechas.
    if (estadoActual === estado) {
      return tx.domicilio.findUniqueOrThrow({ where: { id }, include: { cliente: true } });
    }

    if (!puedeTransicionar(estadoActual, estado)) {
      throw new Error("TRANSICION_INVALIDA");
    }

    if (estado === "confirmado") {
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
          confirmadoEn: actual.confirmadoEn || new Date(),
        },
        include: { cliente: true },
      });
    }

    return tx.domicilio.update({
      where: { id },
      data: {
        estado,
        entregadoEn: estado === "entregado" ? new Date() : null,
      },
      include: { cliente: true },
    });
  });
}
