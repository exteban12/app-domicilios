import { z } from "zod";

const telefonoSchema = z
  .string({ error: "Teléfono inválido" })
  .min(7, "Teléfono inválido")
  .max(20, "Teléfono inválido")
  .regex(/^[0-9+\-\s()]+$/, "Teléfono inválido")
  .refine((value) => value.replace(/\D/g, "").length >= 7, "Teléfono inválido");

export const crearClienteSchema = z.object({
  nombre: z
    .string({ error: "El nombre es obligatorio" })
    .min(1, "El nombre es obligatorio")
    .max(120, "El nombre es demasiado largo"),
  telefono: telefonoSchema,
  direccion: z
    .string({ error: "La dirección es obligatoria" })
    .min(1, "La dirección es obligatoria")
    .max(200, "La dirección es demasiado larga"),
  indicaciones: z.string().max(500, "Las indicaciones son demasiado largas").nullish(),
  fechaNacimiento: z
    .string({ error: "Fecha de nacimiento inválida" })
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha de nacimiento inválida"),
  crearPedido: z.boolean().optional(),
  notaPedido: z.string().max(500, "La nota es demasiado larga").nullish(),
});

export const buscarClienteQuerySchema = z.object({
  telefono: telefonoSchema.optional(),
  q: z
    .string()
    .min(2, "La búsqueda debe tener al menos 2 caracteres")
    .max(50, "La búsqueda es demasiado larga")
    .optional(),
  all: z.literal("1").optional(),
});
