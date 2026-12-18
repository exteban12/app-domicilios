import { z } from "zod";

export const configImpresoraSchema = z.object({
  nombreNegocio: z
    .string({ error: "El nombre del negocio es obligatorio" })
    .min(1, "El nombre del negocio es obligatorio")
    .max(60, "El nombre es demasiado largo"),
  host: z
    .string()
    .max(120, "La dirección IP o host es demasiado larga")
    .nullish()
    .transform((value) => value?.trim() || null),
  puerto: z.coerce
    .number({ error: "Puerto inválido" })
    .int("Puerto inválido")
    .min(1, "Puerto inválido")
    .max(65535, "Puerto inválido"),
  habilitada: z.boolean({ error: "Valor inválido" }),
  anchoPapel: z.union([z.literal(58), z.literal(80)], { error: "Ancho de papel inválido" }),
});
