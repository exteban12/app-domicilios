import { prisma } from "@/backend/core/db";
import {
  APP_TIME_ZONE,
  dateOnlyRange,
  endOfDay,
  formatDateKey,
  startOfDay,
  startOfDayOffset,
  startOfMonth,
} from "@/backend/core/time";

export async function generarReporte(
  period: string,
  fromParam: string | null,
  toParam: string | null,
) {
  const now = new Date();
  let from: Date;
  let to: Date;

  if (fromParam && toParam) {
    const desde = dateOnlyRange(fromParam);
    const hasta = dateOnlyRange(toParam);
    if (!desde || !hasta || desde.from > hasta.from) {
      throw new Error("RANGO_INVALIDO");
    }
    from = desde.from;
    to = hasta.to;
  } else if (period === "week") {
    from = startOfDayOffset(now, -6);
    to = endOfDay(now);
  } else if (period === "month") {
    from = startOfMonth(now);
    to = endOfDay(now);
  } else {
    from = startOfDay(now);
    to = endOfDay(now);
  }

  const whereBase = { confirmadoEn: { gte: from, lte: to } };

  const entregados = await prisma.domicilio.findMany({
    where: { ...whereBase, estado: "entregado", entregadoEn: { gte: from, lte: to } },
    select: { id: true, entregadoEn: true, turnoId: true },
  });
  const confirmados = await prisma.domicilio.count({ where: { ...whereBase, estado: "confirmado" } });
  // Un pedido pendiente puede rechazarse sin pasar por "confirmado"; su fecha
  // válida es la de creación, no confirmadoEn (que sería null).
  const cancelados = await prisma.domicilio.count({
    where: { creadoEn: { gte: from, lte: to }, estado: "cancelado" },
  });

  const porDia: Record<string, number> = {};
  for (const d of entregados) {
    // Clave en la zona del restaurante, no en UTC (evita el desfase nocturno).
    const key = formatDateKey(d.entregadoEn || new Date());
    porDia[key] = (porDia[key] || 0) + 1;
  }
  const dias = Object.entries(porDia)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([fecha, total]) => ({ fecha, total }));

  const porTurnoMap: Record<number, number> = {};
  for (const d of entregados) {
    if (d.turnoId == null) continue;
    porTurnoMap[d.turnoId] = (porTurnoMap[d.turnoId] || 0) + 1;
  }

  const turnosIds = Object.keys(porTurnoMap).map(Number);
  const turnos = turnosIds.length
    ? await prisma.turno.findMany({ where: { id: { in: turnosIds } } })
    : [];
  const porTurno = turnos
    .map((t) => ({ turnoId: t.id, nombre: t.nombre, inicioEn: t.inicioEn, total: porTurnoMap[t.id] || 0 }))
    .sort((a, b) => +new Date(b.inicioEn) - +new Date(a.inicioEn));

  return {
    from,
    to,
    timeZone: APP_TIME_ZONE,
    totals: { entregados: entregados.length, confirmadosPendientes: confirmados, cancelados },
    porDia,
    dias,
    porTurno,
  };
}
