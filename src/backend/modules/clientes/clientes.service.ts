import { prisma } from "@/backend/core/db";
import { clientePublicoSelect } from "@/backend/modules/clientes/cliente-select";

export function parseFechaNacimiento(value: unknown) {
  if (!value) return null;
  const s = String(value).trim();
  if (!s) return null;
  const d = new Date(`${s}T00:00:00`);
  return isNaN(d.getTime()) ? null : d;
}

export function findClienteByTelefono(telefono: string) {
  return prisma.cliente.findUnique({ where: { telefono }, select: clientePublicoSelect });
}

export function searchClientes(q: string) {
  return prisma.cliente.findMany({
    where: {
      OR: [
        { telefono: { contains: q } },
        { nombre: { contains: q } },
      ],
    },
    select: clientePublicoSelect,
    orderBy: { actualizadoEn: "desc" },
    take: 50,
  });
}

export function listClientes() {
  return prisma.cliente.findMany({
    select: clientePublicoSelect,
    orderBy: { nombre: "asc" },
  });
}


