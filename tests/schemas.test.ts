import { describe, expect, it } from "vitest";
import { buscarClienteQuerySchema, crearClienteSchema } from "@/backend/modules/clientes/clientes.schemas";
import { cambiarEstadoDomicilioSchema } from "@/backend/modules/domicilios/domicilios.schemas";
import { reporteQuerySchema } from "@/backend/modules/reportes/reportes.schemas";

const clienteValido = {
  nombre: "Ana Pérez",
  telefono: "300 123 4567",
  direccion: "Calle 10 #5-20",
  fechaNacimiento: "1990-05-05",
};

describe("validación de entrada", () => {
  it("acepta un cliente válido", () => {
    expect(crearClienteSchema.safeParse(clienteValido).success).toBe(true);
  });

  it("rechaza teléfonos y campos inválidos", () => {
    expect(crearClienteSchema.safeParse({ ...clienteValido, telefono: "abc" }).success).toBe(false);
    expect(crearClienteSchema.safeParse({ ...clienteValido, telefono: "123" }).success).toBe(false);
    expect(crearClienteSchema.safeParse({ ...clienteValido, nombre: "" }).success).toBe(false);
    expect(crearClienteSchema.safeParse({ ...clienteValido, direccion: "x".repeat(201) }).success).toBe(false);
    expect(crearClienteSchema.safeParse({ ...clienteValido, fechaNacimiento: "05/05/1990" }).success).toBe(false);
  });

  it("limita la búsqueda y exige sesión solo por intención", () => {
    expect(buscarClienteQuerySchema.safeParse({ telefono: "3001234567" }).success).toBe(true);
    expect(buscarClienteQuerySchema.safeParse({ q: "a" }).success).toBe(false);
    expect(buscarClienteQuerySchema.safeParse({ all: "2" }).success).toBe(false);
    expect(buscarClienteQuerySchema.safeParse({ all: "1" }).success).toBe(true);
  });

  it("solo acepta estados destino conocidos", () => {
    expect(cambiarEstadoDomicilioSchema.safeParse({ estado: "entregado" }).success).toBe(true);
    expect(cambiarEstadoDomicilioSchema.safeParse({ estado: "confirmado" }).success).toBe(true);
    expect(cambiarEstadoDomicilioSchema.safeParse({ estado: "pendiente" }).success).toBe(false);
    expect(cambiarEstadoDomicilioSchema.safeParse({ estado: "inventado" }).success).toBe(false);
  });

  it("valida fechas reales en reportes", () => {
    expect(reporteQuerySchema.safeParse({ period: "week" }).success).toBe(true);
    expect(reporteQuerySchema.safeParse({ from: "2024-02-29", to: "2024-03-01" }).success).toBe(true);
    expect(reporteQuerySchema.safeParse({ from: "2026-02-30", to: "2026-03-01" }).success).toBe(false);
    expect(reporteQuerySchema.safeParse({ from: "2026-03-01", to: "2026-02-01" }).success).toBe(false);
    expect(reporteQuerySchema.safeParse({ period: "custom" }).success).toBe(false);
  });
});
