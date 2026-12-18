import { detectarBarrio } from "./domicilio-tarifas";
import { formatCOP } from "./menu";
import { RECIBO_LOGO_DATA_URI } from "./recibo-logo-data";

export type DomicilioRecibo = {
  id: number;
  numeroTurno?: number | null;
  estado: string;
  creadoEn?: string | Date | null;
  total?: number | null;
  costoDomicilio?: number | null;
  barrioEntrega?: string | null;
  especificaciones?: string | null;
  direccionEntrega?: string | null;
  indicacionesEntrega?: string | null;
  notaPedido?: string | null;
  cliente?: {
    nombre?: string | null;
    telefono?: string | null;
    direccion?: string | null;
    indicaciones?: string | null;
  } | null;
  items?: Array<{
    nombre: string;
    cantidad: number;
    precio: number;
    guarniciones?: string | null;
    notas?: string | null;
  }> | null;
};

const ESTADO_TEXTO: Record<string, string> = {
  pendiente: "PENDIENTE",
  confirmado: "CONFIRMADO",
  entregado: "ENTREGADO",
  cancelado: "CANCELADO",
};

const NEGOCIO_POR_DEFECTO = "LA MORDIDA";

function wrap(text: string, width: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= width) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function wrapIndent(texto: string, width: number, indent = "   ") {
  return wrap(texto, Math.max(8, width - indent.length)).map((line) => indent + line);
}

function centrar(texto: string, width: number) {
  if (texto.length >= width) return texto;
  const pad = Math.floor((width - texto.length) / 2);
  return " ".repeat(pad) + texto;
}

function fila(izquierda: string, derecha: string, width: number): string[] {
  const espacio = width - derecha.length;
  if (izquierda.length <= espacio - 1) {
    return [izquierda + " ".repeat(Math.max(1, espacio - izquierda.length)) + derecha];
  }

  const lineas = wrap(izquierda, Math.max(8, espacio - 1));
  const ultima = lineas.pop() ?? "";
  return [...lineas, ultima + " ".repeat(Math.max(1, espacio - ultima.length)) + derecha];
}

function fechaLocal(value?: string | Date | null) {
  const date = value ? new Date(value) : new Date();
  if (isNaN(date.getTime())) return "-";
  try {
    return new Intl.DateTimeFormat("es-CO", {
      dateStyle: "short",
      timeStyle: "short",
      timeZone: process.env.APP_TIME_ZONE || "America/Bogota",
    }).format(date);
  } catch {
    return date.toLocaleString("es-CO");
  }
}

function esNegocioPorDefecto(nombreNegocio: string) {
  return nombreNegocio.trim().toUpperCase() === NEGOCIO_POR_DEFECTO;
}

function datosPedido(domicilio: DomicilioRecibo, nombreNegocio: string) {
  const items = domicilio.items ?? [];
  const conTurno = Boolean(domicilio.numeroTurno);
  const estado = ESTADO_TEXTO[domicilio.estado] ?? String(domicilio.estado).toUpperCase();
  const direccion =
    domicilio.direccionEntrega ?? domicilio.cliente?.direccion ?? "Sin dirección";
  const indicaciones =
    domicilio.indicacionesEntrega ?? domicilio.cliente?.indicaciones ?? null;
  const costoDomicilio = Math.max(0, domicilio.costoDomicilio ?? 0);
  const total = Math.max(0, domicilio.total ?? 0);
  const subtotalProductos = Math.max(0, total - costoDomicilio);
  const barrio =
    domicilio.barrioEntrega?.trim() || detectarBarrio(direccion, indicaciones)?.nombre || null;
  return {
    items,
    etiquetaNumero: conTurno ? "PEDIDO" : "SOLICITUD",
    numero: conTurno ? `#${domicilio.numeroTurno}` : `#${domicilio.id}`,
    estado,
    fecha: fechaLocal(domicilio.creadoEn),
    nombreNegocio: nombreNegocio.trim() || NEGOCIO_POR_DEFECTO,
    mostrarNegocio: !esNegocioPorDefecto(nombreNegocio),
    clienteNombre: domicilio.cliente?.nombre?.trim() || "-",
    clienteTelefono: domicilio.cliente?.telefono?.trim() || "-",
    direccion,
    indicaciones,
    barrio,
    costoDomicilio,
    subtotalProductos,
    total,
  };
}

export function anchoCaracteres(anchoPapel = 80) {
  return anchoPapel >= 80 ? 48 : 32;
}

/**
 * Construye el texto del recibo en monoespaciado, listo para una impresora
 * térmica POS o para imprimirse desde el navegador. El logo se envía aparte
 * como imagen raster (ver logoRasterEscPos); este texto va justo debajo.
 */
export function construirReciboTexto(
  domicilio: DomicilioRecibo,
  anchoPapel = 80,
  nombreNegocio = "LA MORDIDA",
) {
  const width = anchoCaracteres(anchoPapel);
  const sep = "-".repeat(width);
  const sepFuerte = "=".repeat(width);
  const lineas: string[] = [];
  const push = (...nuevas: string[]) => lineas.push(...nuevas);
  const datos = datosPedido(domicilio, nombreNegocio);

  if (datos.mostrarNegocio) {
    push(centrar(datos.nombreNegocio.toUpperCase(), width));
  }
  push(centrar("Magangué, Bolívar", width));

  push(sepFuerte);
  push(...fila(`${datos.etiquetaNumero} ${datos.numero}`, datos.estado, width));
  push(`Fecha: ${datos.fecha}`);
  push(sepFuerte);

  push("CLIENTE");
  push(datos.clienteNombre);
  push(`Tel: ${datos.clienteTelefono}`);
  push(...wrap(`Dir: ${datos.direccion}`, width));
  if (datos.indicaciones) push(...wrap(`Ind: ${datos.indicaciones}`, width));
  push(sep);

  push("PRODUCTOS");
  if (datos.items.length === 0) {
    push("(Sin detalle de productos)");
  } else {
    for (const item of datos.items) {
      const valor = item.precio > 0 ? formatCOP(item.precio * item.cantidad) : "Por confirmar";
      push(...fila(`${item.cantidad} x ${item.nombre}`, valor, width));
      if (item.cantidad > 1 && item.precio > 0) {
        push(...wrapIndent(`Precio unitario: ${formatCOP(item.precio)}`, width));
      }
      if (item.guarniciones) push(...wrapIndent(`Guarniciones: ${item.guarniciones}`, width));
      if (item.notas) push(...wrapIndent(`Nota: ${item.notas}`, width));
    }
  }
  push(sep);

  if (datos.costoDomicilio > 0) {
    if (datos.items.length > 0 || datos.subtotalProductos > 0) {
      push(...fila("SUBTOTAL PRODUCTOS", formatCOP(datos.subtotalProductos), width));
    }
    push(
      ...fila(
        `DOMICILIO (${(datos.barrio ?? "zona general").toUpperCase()})`,
        formatCOP(datos.costoDomicilio),
        width,
      ),
    );
    push(...fila("TOTAL A PAGAR", formatCOP(datos.total), width));
  } else {
    push(...fila("TOTAL PRODUCTOS", formatCOP(datos.total), width));
  }

  if (domicilio.notaPedido) {
    push(sepFuerte);
    push("NOTA DEL PEDIDO");
    push(...wrap(domicilio.notaPedido, width));
  }

  if (domicilio.especificaciones) {
    push(sepFuerte);
    push("ESPECIFICACIONES");
    push(...wrap(domicilio.especificaciones, width));
  }

  push(sepFuerte, centrar("¡Gracias por su pedido!", width), centrar("FÁBRICA DE SABORES", width));
  push(sepFuerte);
  push(centrar("LA PROPINA ES 100% VOLUNTARIA", width));
  push(centrar("LEY 1935 DE 2018", width));
  push(sep);
  push(...wrap("Esto no es una factura electrónica, solo un comprobante de pago.", width));

  return lineas.join("\n");
}

function escapeHtml(texto: string) {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Documento HTML del recibo para imprimir desde el navegador (respaldo cuando
 * la impresora POS no está configurada o falla). Incluye el logo incrustado
 * para que la ventana sea autocontenida y se imprima solo el recibo.
 */
export function reciboHtml(
  domicilio: DomicilioRecibo,
  anchoPapel = 80,
  nombreNegocio = "LA MORDIDA",
) {
  const ancho = anchoPapel >= 80 ? 80 : 58;
  const fontSize = ancho >= 80 ? 11.5 : 10.5;
  const datos = datosPedido(domicilio, nombreNegocio);

  const itemsHtml = datos.items.length === 0
    ? `<p class="vacio">Sin detalle de productos (registro manual).</p>`
    : datos.items
        .map((item) => {
          const valor = item.precio > 0 ? formatCOP(item.precio * item.cantidad) : "Por confirmar";
          const sub: string[] = [];
          if (item.cantidad > 1 && item.precio > 0) {
            sub.push(`Precio unitario: ${formatCOP(item.precio)}`);
          }
          if (item.guarniciones) sub.push(`Guarniciones: ${item.guarniciones}`);
          if (item.notas) sub.push(`Nota: ${item.notas}`);
          return `<div class="item">
            <div class="item-info">
              <div class="item-linea">
                <span class="cant">${item.cantidad}×</span>
                <span class="nombre">${escapeHtml(item.nombre)}</span>
              </div>
              ${sub.length ? `<div class="item-sub">${sub.map(escapeHtml).join("<br />")}</div>` : ""}
            </div>
            <span class="item-precio">${escapeHtml(valor)}</span>
          </div>`;
        })
        .join("\n");

  const resumenHtml =
    datos.costoDomicilio > 0
      ? `${
          datos.items.length > 0 || datos.subtotalProductos > 0
            ? `<div class="resumen-fila"><span>Subtotal productos</span><span>${escapeHtml(formatCOP(datos.subtotalProductos))}</span></div>`
            : ""
        }
        <div class="resumen-fila"><span>Domicilio (${escapeHtml(datos.barrio ?? "zona por confirmar")})</span><span>${escapeHtml(formatCOP(datos.costoDomicilio))}</span></div>
        <div class="total-fila">
          <span class="total-etiqueta">Total a pagar</span>
          <span class="total-valor">${escapeHtml(formatCOP(datos.total))}</span>
        </div>`
      : `<div class="total-fila">
          <span class="total-etiqueta">Total productos</span>
          <span class="total-valor">${escapeHtml(formatCOP(datos.total))}</span>
        </div>`;

  const cajas: string[] = [];
  if (domicilio.notaPedido) {
    cajas.push(`<div class="caja">
      <p class="titulo">Nota del pedido</p>
      <p>${escapeHtml(domicilio.notaPedido)}</p>
    </div>`);
  }
  if (domicilio.especificaciones) {
    cajas.push(`<div class="caja">
      <p class="titulo">Especificaciones</p>
      <p>${escapeHtml(domicilio.especificaciones)}</p>
    </div>`);
  }

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Recibo ${escapeHtml(datos.etiquetaNumero)} ${escapeHtml(datos.numero)} · ${escapeHtml(datos.nombreNegocio)}</title>
<style>
  @page { size: ${ancho}mm auto; margin: 0; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body {
    background: #cfcfcf;
    color: #111;
    font-family: "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .barra {
    position: sticky; top: 0; z-index: 10;
    display: flex; align-items: center; justify-content: center; gap: 10px;
    padding: 12px; background: #111; color: #f5f5f5;
    font-family: Arial, sans-serif; font-size: 13px;
  }
  .barra button {
    background: #facc15; color: #111; border: 0; border-radius: 999px;
    padding: 10px 22px; font-weight: 800; font-size: 14px; cursor: pointer;
  }
  .barra button:hover { background: #eab308; }
  .hoja { padding: 20px 12px 36px; display: flex; justify-content: center; }
  .recibo {
    width: ${ancho}mm;
    background: #fff;
    padding: 5mm 4mm 6mm;
    font-size: ${fontSize}px;
    line-height: 1.4;
    box-shadow: 0 12px 40px rgba(0, 0, 0, 0.28);
  }
  .cabecera { text-align: center; padding-bottom: 3mm; }
  .logo { display: block; width: ${ancho >= 80 ? "84%" : "94%"}; height: auto; margin: 0 auto 2mm; }
  .negocio { font-size: 0.9em; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; }
  .ciudad { font-size: 0.8em; color: #555; letter-spacing: 0.04em; }
  .pedido {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 1mm 2mm;
    border-top: 1.5px solid #111; border-bottom: 1.5px solid #111;
    padding: 2.4mm 0;
  }
  .pedido-id { display: flex; align-items: baseline; gap: 1.6mm; }
  .pedido-etiqueta { font-size: 0.7em; font-weight: 800; letter-spacing: 0.14em; color: #555; text-transform: uppercase; }
  .pedido-numero { font-size: 2em; font-weight: 900; line-height: 1; letter-spacing: -0.02em; }
  .estado {
    display: inline-block; padding: 0.7mm 2.2mm; border-radius: 999px;
    background: #111; color: #fff;
    font-size: 0.64em; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase;
    white-space: nowrap;
  }
  .fecha { flex-basis: 100%; font-size: 0.78em; color: #555; }
  .seccion { padding-top: 2.6mm; }
  .titulo {
    margin: 0 0 1.2mm;
    font-size: 0.66em; font-weight: 800; letter-spacing: 0.16em; text-transform: uppercase; color: #666;
  }
  .cliente-nombre { font-size: 1.08em; font-weight: 800; }
  .dato { display: flex; gap: 1.6mm; font-size: 0.86em; margin-top: 0.5mm; }
  .dato .k { flex: 0 0 auto; min-width: 6.5mm; color: #666; }
  .dato .v { flex: 1; min-width: 0; word-break: break-word; }
  .items { padding-top: 2mm; }
  .item {
    display: flex; justify-content: space-between; gap: 2mm;
    padding: 1.5mm 0; border-bottom: 1px dotted #cfcfcf;
    break-inside: avoid;
  }
  .item:last-child { border-bottom: 0; }
  .item-info { flex: 1; min-width: 0; }
  .item-linea { display: flex; align-items: baseline; gap: 1.4mm; }
  .cant { flex: 0 0 auto; min-width: 5mm; font-weight: 800; font-variant-numeric: tabular-nums; }
  .nombre { font-weight: 600; word-break: break-word; }
  .item-sub { margin: 0.4mm 0 0 6.4mm; font-size: 0.76em; color: #555; }
  .item-precio { flex: 0 0 auto; font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .vacio { margin: 1mm 0 0; font-size: 0.86em; color: #555; }
  .totales { margin-top: 2.4mm; border-top: 1.5px solid #111; padding-top: 2.2mm; }
  .resumen-fila {
    display: flex; justify-content: space-between; gap: 2mm;
    margin-bottom: 1mm; font-size: 0.88em; font-variant-numeric: tabular-nums;
  }
  .resumen-fila span:first-child { color: #555; }
  .total-fila {
    display: flex; justify-content: space-between; align-items: baseline; gap: 2mm;
    margin-top: 1.2mm; padding-top: 1.6mm; border-top: 1px solid #111;
  }
  .total-etiqueta { font-size: 0.86em; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; }
  .total-valor { font-size: 1.65em; font-weight: 900; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
  .caja {
    margin-top: 2.8mm; padding: 2.2mm 2.4mm;
    border: 1px solid #111; border-radius: 1.6mm;
    break-inside: avoid;
  }
  .caja .titulo { color: #111; margin-bottom: 0.8mm; }
  .caja p:last-child { margin: 0; font-size: 0.86em; white-space: pre-wrap; word-break: break-word; }
  .pie { margin-top: 5mm; text-align: center; }
  .gracias { font-size: 0.96em; font-weight: 800; }
  .firma { margin-top: 0.8mm; font-size: 0.64em; letter-spacing: 0.18em; text-transform: uppercase; color: #666; }
  .legal {
    margin-top: 3.6mm; padding-top: 2.4mm; border-top: 1px dashed #888;
    text-align: center; font-size: 0.72em; line-height: 1.45; color: #444;
  }
  .legal p { margin: 0; }
  .legal .propina { margin-bottom: 0.8mm; font-weight: 700; color: #111; }
  @media print {
    html, body { background: #fff; }
    .barra { display: none; }
    .hoja { padding: 0; display: block; }
    .recibo { width: 100%; box-shadow: none; padding: 3mm 4mm 5mm; }
    .estado { background: #000 !important; color: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
</style>
</head>
<body>
  <div class="barra">
    <button onclick="window.print()">Imprimir recibo</button>
  </div>
  <div class="hoja">
    <article class="recibo">
      <header class="cabecera">
        <img class="logo" src="${RECIBO_LOGO_DATA_URI}" alt="LA MORDIDA · Fábrica de sabores" />
        ${datos.mostrarNegocio ? `<div class="negocio">${escapeHtml(datos.nombreNegocio)}</div>` : ""}
        <div class="ciudad">Magangué, Bolívar</div>
      </header>

      <section class="pedido">
        <div class="pedido-id">
          <span class="pedido-etiqueta">${escapeHtml(datos.etiquetaNumero)}</span>
          <span class="pedido-numero">${escapeHtml(datos.numero)}</span>
        </div>
        <span class="estado">${escapeHtml(datos.estado)}</span>
        <div class="fecha">Fecha: ${escapeHtml(datos.fecha)}</div>
      </section>

      <section class="seccion">
        <p class="titulo">Cliente</p>
        <div class="cliente-nombre">${escapeHtml(datos.clienteNombre)}</div>
        <div class="dato"><span class="k">Tel</span><span class="v">${escapeHtml(datos.clienteTelefono)}</span></div>
        <div class="dato"><span class="k">Dir</span><span class="v">${escapeHtml(datos.direccion)}</span></div>
        ${datos.indicaciones ? `<div class="dato"><span class="k">Ind</span><span class="v">${escapeHtml(datos.indicaciones)}</span></div>` : ""}
      </section>

      <section class="seccion items">
        <p class="titulo">Productos</p>
        ${itemsHtml}
      </section>

      <section class="totales">
        ${resumenHtml}
      </section>

      ${cajas.join("\n")}

      <footer class="pie">
        <div class="gracias">¡Gracias por su pedido!</div>
        <div class="firma">${escapeHtml(datos.nombreNegocio)} · Fábrica de sabores</div>
      </footer>

      <div class="legal">
        <p class="propina">La propina es 100% voluntaria · Ley 1935 de 2018.</p>
        <p>Esto no es una factura electrónica, solo un comprobante de pago.</p>
      </div>
    </article>
  </div>
  <script>window.addEventListener("load", function () { setTimeout(function () { window.print(); }, 300); });</script>
</body>
</html>`;
}
