import type { Prisma } from "@prisma/client";

/**
 * Campos públicos de un cliente. Nunca se debe devolver `passwordHash` al
 * navegador (ni al panel ni al registro público).
 */
export const clientePublicoSelect: Prisma.ClienteSelect = {
  id: true,
  nombre: true,
  telefono: true,
  direccion: true,
  indicaciones: true,
  fechaNacimiento: true,
  creadoEn: true,
  actualizadoEn: true,
};
