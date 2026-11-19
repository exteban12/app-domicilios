import { prisma } from "@/backend/core/db";

export function getTurnoAbierto() {
  return prisma.turno.findFirst({
    where: { estado: "abierto" },
    orderBy: { inicioEn: "desc" },
  });
}

export function getTurnosRecientes() {
  return prisma.turno.findMany({ orderBy: { inicioEn: "desc" }, take: 10 });
}

export async function abrirTurno() {
  const existing = await prisma.turno.findFirst({ where: { estado: "abierto" } });
  if (existing) return existing;
  return prisma.turno.create({ data: { estado: "abierto", ultimoNumero: 0 } });
}

export function cerrarTurno(id: number) {
  return prisma.turno.update({
    where: { id },
    data: { estado: "cerrado", finEn: new Date() },
  });
}
