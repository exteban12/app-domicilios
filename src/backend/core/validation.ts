import { z } from "zod";

export function firstError(error: z.ZodError) {
  return error.issues[0]?.message || "Datos inválidos";
}

export const idParam = z.coerce.number().int().positive();
