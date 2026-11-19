import { z } from "zod";

export const loginSchema = z.object({
  password: z
    .string({ error: "La contraseña es obligatoria" })
    .min(1, "La contraseña es obligatoria")
    .max(200, "Contraseña inválida"),
});
