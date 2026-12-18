import { z } from "zod";

const telefonoSchema = z
  .string({ error: "Teléfono inválido" })
  .min(7, "Teléfono inválido")
  .max(20, "Teléfono inválido")
  .regex(/^[0-9+\-\s()]+$/, "Teléfono inválido")
  .refine((value) => value.replace(/\D/g, "").length >= 7, "Teléfono inválido");

export const buscarClienteQuerySchema = z.object({
  telefono: telefonoSchema.optional(),
  q: z
    .string()
    .min(2, "La búsqueda debe tener al menos 2 caracteres")
    .max(50, "La búsqueda es demasiado larga")
    .optional(),
  all: z.literal("1").optional(),
});
