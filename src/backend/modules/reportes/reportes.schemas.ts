import { z } from "zod";
import { isValidDateOnly } from "@/backend/core/time";

const fechaSchema = z
  .string({ error: "Fecha inválida" })
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida")
  .refine(isValidDateOnly, "Fecha inválida");

export const reporteQuerySchema = z
  .object({
    period: z.enum(["today", "week", "month", "custom"]).optional(),
    from: fechaSchema.optional(),
    to: fechaSchema.optional(),
  })
  .superRefine((value, ctx) => {
    if ((value.from && !value.to) || (!value.from && value.to)) {
      ctx.addIssue({
        code: "custom",
        message: "Debes indicar desde y hasta",
        path: ["from"],
      });
      return;
    }
    if (value.period === "custom" && (!value.from || !value.to)) {
      ctx.addIssue({
        code: "custom",
        message: "El rango personalizado requiere desde y hasta",
        path: ["from"],
      });
      return;
    }
    if (value.from && value.to && value.from > value.to) {
      ctx.addIssue({
        code: "custom",
        message: "La fecha desde no puede ser mayor que la fecha hasta",
        path: ["from"],
      });
    }
  });
