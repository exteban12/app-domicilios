import { prisma } from "@/backend/core/db";
import { APP_TIME_ZONE } from "@/backend/core/time";
import { puedeTransicionar } from "@/backend/modules/domicilios/domicilios.rules";
import { clientePublicoSelect } from "@/backend/modules/clientes/cliente-select";
import { calcularCostoDomicilio } from "@/shared/domicilio-tarifas";
import type { EstadoDomicilio } from "@/shared/types";

export function listDomiciliosPendientes() {
  return prisma.domicilio.findMany({
    where: { estado: "pendiente" },
    include: { cliente: { select: clientePublicoSelect }, items: true },
    orderBy: { creadoEn: "desc" },
  });
}

export function listDomiciliosPorTurno(turnoId: number) {
  return prisma.domicilio.findMany({
    where: { turnoId, estado: { not: "pendiente" } },
    include: { cliente: { select: clientePublicoSelect }, items: true },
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

    const cliente = await tx.cliente.findUnique({ where: { id: clienteId } });
    if (!cliente) throw new Error("CLIENTE_NO_ENCONTRADO");

    const fecha = new Date();
    const costo = calcularCostoDomicilio({
      direccion: cliente.direccion,
      indicaciones: cliente.indicaciones,
      fecha,
      timeZone: APP_TIME_ZONE,
    });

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
        direccionEntrega: cliente.direccion,
        indicacionesEntrega: cliente.indicaciones,
        barrioEntrega: costo.barrio,
        costoDomicilio: costo.tarifa,
        total: costo.tarifa,
        estado: "confirmado",
        confirmadoEn: fecha,
      },
      include: { cliente: { select: clientePublicoSelect }, items: true },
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
      return tx.domicilio.findUniqueOrThrow({ where: { id }, include: { cliente: { select: clientePublicoSelect }, items: true } });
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

      // Pedidos creados antes de calcular el domicilio automáticamente:
      // al confirmarlos se agrega la tarifa del barrio una sola vez.
      let cobroDomicilio: {
        direccionEntrega?: string | null;
        indicacionesEntrega?: string | null;
        barrioEntrega?: string | null;
        costoDomicilio?: number;
        total?: number;
      } = {};
      if (actual.costoDomicilio === 0) {
        const cliente = await tx.cliente.findUnique({ where: { id: actual.clienteId } });
        const costo = calcularCostoDomicilio({
          direccion: actual.direccionEntrega ?? cliente?.direccion,
          indicaciones: actual.indicacionesEntrega ?? cliente?.indicaciones,
          timeZone: APP_TIME_ZONE,
        });
        cobroDomicilio = {
          direccionEntrega: actual.direccionEntrega ?? cliente?.direccion ?? null,
          indicacionesEntrega: actual.indicacionesEntrega ?? cliente?.indicaciones ?? null,
          barrioEntrega: actual.barrioEntrega ?? costo.barrio,
          costoDomicilio: costo.tarifa,
          total: actual.total + costo.tarifa,
        };
      }

      return tx.domicilio.update({
        where: { id },
        data: {
          estado: "confirmado",
          turnoId: turno.id,
          numeroTurno: updated.ultimoNumero,
          confirmadoEn: actual.confirmadoEn || new Date(),
          ...cobroDomicilio,
        },
        include: { cliente: { select: clientePublicoSelect }, items: true },
      });
    }

    return tx.domicilio.update({
      where: { id },
      data: {
        estado,
        entregadoEn: estado === "entregado" ? new Date() : null,
      },
      include: { cliente: { select: clientePublicoSelect }, items: true },
    });
  });
}
