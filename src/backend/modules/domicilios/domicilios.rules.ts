import type { EstadoDomicilio } from "@/shared/types";

/**
 * Transiciones permitidas del ciclo de vida de un domicilio.
 *
 * - `pendiente`: solicitud creada desde el registro público.
 * - `confirmado`: ya tiene número de turno y está en cocina.
 * - `entregado` / `cancelado`: estados finales.
 */
export const TRANSICIONES: Record<EstadoDomicilio, readonly EstadoDomicilio[]> = {
  pendiente: ["confirmado", "cancelado"],
  confirmado: ["entregado", "cancelado"],
  entregado: [],
  cancelado: [],
};

export function puedeTransicionar(actual: EstadoDomicilio, siguiente: EstadoDomicilio) {
  return actual === siguiente || TRANSICIONES[actual].includes(siguiente);
}

export function esEstadoDomicilio(value: string): value is EstadoDomicilio {
  return value in TRANSICIONES;
}
