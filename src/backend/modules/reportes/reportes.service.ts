import { prisma } from "@/backend/core/db";

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function endOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

export async function generarReporte(
  period: string,
  fromParam: string | null,
  toParam: string | null,
) {
  let from: Date;
  let to: Date = endOfDay(new Date());
  const now = new Date();

  if (fromParam && toParam) {
    from = startOfDay(new Date(fromParam));
    to = endOfDay(new Date(toParam));
  } else if (period === "week") {
    from = startOfDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6));
  } else if (period === "month") {
    from = startOfDay(new Date(now.getFullYear(), now.getMonth(), 1));
  } else {
    from = startOfDay(now);
  }

  const whereBase = { confirmadoEn: { gte: from, lte: to } };

  const entregados = await prisma.domicilio.findMany({
    where: { ...whereBase, estado: "entregado", entregadoEn: { gte: from, lte: to } },
    select: { id: true, entregadoEn: true, turnoId: true },
  });
  const confirmados = await prisma.domicilio.count({ where: { ...whereBase, estado: "confirmado" } });
  const cancelados = await prisma.domicilio.count({ where: { ...whereBase, estado: "cancelado" } });

  const porDia: Record<string, number> = {};
  for (const d of entregados) {
    const key = (d.entregadoEn || new Date()).toISOString().slice(0, 10);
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
    totals: { entregados: entregados.length, confirmadosPendientes: confirmados, cancelados },
    porDia,
    dias,
    porTurno,
  };
}
