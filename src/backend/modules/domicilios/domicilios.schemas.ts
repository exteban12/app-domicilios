import { z } from "zod";

export const crearDomicilioSchema = z.object({
  clienteId: z.coerce.number({ error: "Cliente inválido" }).int().positive("Cliente inválido"),
  turnoId: z.coerce.number({ error: "Turno inválido" }).int().positive("Turno inválido"),
  notaPedido: z.string().max(500, "La nota es demasiado larga").nullish(),
});

export const cambiarEstadoDomicilioSchema = z.object({
  estado: z.enum(["entregado", "cancelado", "confirmado"], { error: "Estado inválido" }),
});
