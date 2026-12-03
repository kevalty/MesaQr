import { z } from 'zod'

export const ItemSchema = z.object({
  producto_id: z.string().uuid(),
  cantidad: z.number().int().min(1).max(50),
  modificadores_ids: z.array(z.string().uuid()).default([]),
  nota: z.string().max(140).optional(),
})

export const CrearPedidoSchema = z.object({
  sesionId: z.string().uuid(),
  nombreCliente: z.string().min(1).max(60),
  items: z.array(ItemSchema).min(1).max(20),
  claveIdempotencia: z.string().uuid(),
})

export type CrearPedidoInput = z.infer<typeof CrearPedidoSchema>
