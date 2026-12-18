import { z } from "zod";

const telefonoSchema = z
  .string({ error: "Teléfono inválido" })
  .min(7, "Teléfono inválido")
  .max(20, "Teléfono inválido")
  .regex(/^[0-9+\-\s()]+$/, "Teléfono inválido")
  .refine((value) => value.replace(/\D/g, "").length >= 7, "Teléfono inválido");

export const passwordSchema = z
  .string({ error: "La contraseña es obligatoria" })
  .min(6, "La contraseña debe tener al menos 6 caracteres")
  .max(72, "La contraseña es demasiado larga");

export const registroClienteSchema = z.object({
  nombre: z
    .string({ error: "El nombre es obligatorio" })
    .min(1, "El nombre es obligatorio")
    .max(120, "El nombre es demasiado largo"),
  telefono: telefonoSchema,
  password: passwordSchema,
  direccion: z
    .string({ error: "La dirección es obligatoria" })
    .min(1, "La dirección es obligatoria")
    .max(200, "La dirección es demasiado larga"),
  indicaciones: z.string().max(500, "Las indicaciones son demasiado largas").nullish(),
  fechaNacimiento: z
    .string({ error: "Fecha de nacimiento inválida" })
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha de nacimiento inválida"),
});

export const loginClienteSchema = z.object({
  telefono: telefonoSchema,
  password: z.string({ error: "La contraseña es obligatoria" }).min(1, "La contraseña es obligatoria"),
});
