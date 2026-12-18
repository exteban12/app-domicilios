import { describe, expect, it } from "vitest";
import { construirReciboTexto, reciboHtml, type DomicilioRecibo } from "@/shared/recibo";

const pedido: DomicilioRecibo = {
  id: 7,
  numeroTurno: 3,
  estado: "confirmado",
  creadoEn: "2026-12-17T21:00:00.000Z",
  direccionEntrega: "Calle 20 #12-34, Barrio Sur",
  indicacionesEntrega: "Casa esquinera de rejas blancas",
  barrioEntrega: "Sur",
  costoDomicilio: 4000,
  total: 66000,
  especificaciones: "Sin cebolla y salsas aparte.",
  cliente: {
    nombre: "María Fernández",
    telefono: "3990005678",
    direccion: "Calle 20 #12-34, Barrio Sur",
  },
  items: [
    { nombre: "La Clásica", cantidad: 1, precio: 18000 },
    { nombre: "Bacon Deluxe", cantidad: 1, precio: 22000 },
    { nombre: "Jugo de maracuyá", cantidad: 2, precio: 6000 },
    { nombre: "Coca-Cola Original", cantidad: 1, precio: 10000 },
  ],
};

describe("recibo impreso", () => {
  it("muestra subtotal, domicilio por barrio, total a pagar y avisos legales", () => {
    const texto = construirReciboTexto(pedido, 80, "LA MORDIDA");
    expect(texto).toContain("SUBTOTAL PRODUCTOS");
    expect(texto).toContain("$62.000");
    expect(texto).toContain("DOMICILIO (SUR)");
    expect(texto).toContain("$4.000");
    expect(texto).toContain("TOTAL A PAGAR");
    expect(texto).toContain("$66.000");
    expect(texto).not.toContain("se paga aparte");
    expect(texto).toContain("LA PROPINA ES 100% VOLUNTARIA");
    expect(texto).toContain("LEY 1935 DE 2018");
    expect(texto.replace(/\s+/g, " ")).toContain(
      "Esto no es una factura electrónica, solo un comprobante de pago.",
    );
  });

  it("genera el HTML con logo, totales y avisos al final", () => {
    const html = reciboHtml(pedido, 80, "LA MORDIDA");
    expect(html).toContain('class="logo"');
    expect(html).toContain("Domicilio (Sur)");
    expect(html).toContain("$4.000");
    expect(html).toContain("$66.000");
    expect(html).toContain("Total a pagar");
    expect(html).toContain("La propina es 100% voluntaria · Ley 1935 de 2018.");
    expect(html).toContain("Esto no es una factura electrónica, solo un comprobante de pago.");
    expect(html).not.toContain("se paga aparte");
  });

  it("mantiene compatibilidad con recibos antiguos sin costo de domicilio", () => {
    const antiguo: DomicilioRecibo = {
      ...pedido,
      costoDomicilio: 0,
      barrioEntrega: null,
      total: 62000,
    };
    const texto = construirReciboTexto(antiguo, 80, "LA MORDIDA");
    expect(texto).toContain("TOTAL PRODUCTOS");
    expect(texto).toContain("$62.000");
    expect(texto).not.toContain("DOMICILIO (");
  });
});
