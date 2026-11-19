import { z } from "zod";

export const reporteQuerySchema = z.object({
  period: z.enum(["today", "week", "month", "custom"]).optional(),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha desde inválida").optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha hasta inválida").optional(),
});
