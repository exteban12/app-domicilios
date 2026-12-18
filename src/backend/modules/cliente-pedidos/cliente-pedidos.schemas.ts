import { z } from "zod";

const itemPedidoSchema = z.object({
  id: z.string({ error: "Producto inválido" }).min(1, "Producto inválido"),
  cantidad: z.coerce
    .number({ error: "Cantidad inválida" })
    .int("Cantidad inválida")
    .min(1, "Cantidad inválida")
    .max(20, "Cantidad máxima por producto: 20"),
  notas: z.string().max(300, "Las notas del producto son demasiado largas").nullish(),
});

export const crearPedidoClienteSchema = z.object({
  items: z
    .array(itemPedidoSchema)
    .min(1, "Agrega al menos un producto")
    .max(30, "Demasiados productos en el pedido"),
  especificaciones: z
    .string()
    .max(800, "Las especificaciones son demasiado largas")
    .nullish(),
});
