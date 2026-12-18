import net from "node:net";
import { prisma } from "@/backend/core/db";
import { clientePublicoSelect } from "@/backend/modules/clientes/cliente-select";
import { logoRasterEscPos } from "@/backend/modules/impresion/logo-raster";
import { construirReciboTexto, reciboHtml } from "@/shared/recibo";

export const IMPRESORA_ID = 1;

export type ImpresoraConfig = {
  id: number;
  nombreNegocio: string;
  host: string | null;
  puerto: number;
  habilitada: boolean;
  anchoPapel: number;
  actualizadoEn: Date;
};

export const CONFIG_POR_DEFECTO: ImpresoraConfig = {
  id: IMPRESORA_ID,
  nombreNegocio: "LA MORDIDA",
  host: null,
  puerto: 9100,
  habilitada: false,
  anchoPapel: 80,
  actualizadoEn: new Date(0),
};

export async function getImpresoraConfig(): Promise<ImpresoraConfig> {
  const config = await prisma.impresoraConfig.findUnique({ where: { id: IMPRESORA_ID } });
  return config ?? CONFIG_POR_DEFECTO;
}

export type GuardarImpresoraInput = {
  nombreNegocio: string;
  host: string | null;
  puerto: number;
  habilitada: boolean;
  anchoPapel: number;
};

export function guardarImpresoraConfig(input: GuardarImpresoraInput) {
  return prisma.impresoraConfig.upsert({
    where: { id: IMPRESORA_ID },
    update: input,
    create: { id: IMPRESORA_ID, ...input },
  });
}

function escPosBuffer(texto: string, anchoPapel: number) {
  return Buffer.concat([
    Buffer.from([0x1b, 0x40]), // ESC @ inicializar
    Buffer.from([0x1b, 0x74, 16]), // ESC t 16: tabla WPC1252 (acentos)
    logoRasterEscPos(anchoPapel), // logo de LA MORDIDA en la parte superior
    Buffer.from(`${texto}\n\n\n\n`, "latin1"),
    Buffer.from([0x1d, 0x56, 0x00]), // corte de papel
  ]);
}

export type ResultadoImpresion =
  | { enviado: true }
  | { enviado: false; motivo: "NO_CONFIGURADA" | "TIMEOUT" | "ERROR"; error?: string };

export function enviarTextoAImpresora(texto: string, config: ImpresoraConfig): Promise<ResultadoImpresion> {
  const host = config.host;
  if (!config.habilitada || !host) {
    return Promise.resolve({ enviado: false, motivo: "NO_CONFIGURADA" });
  }

  const puerto = config.puerto;
  const buffer = escPosBuffer(texto, config.anchoPapel);

  return new Promise((resolve) => {
    const socket = new net.Socket();
    let terminado = false;

    const finalizar = (resultado: ResultadoImpresion) => {
      if (terminado) return;
      terminado = true;
      socket.destroy();
      resolve(resultado);
    };

    socket.setTimeout(6000);
    socket.once("error", (error) =>
      finalizar({ enviado: false, motivo: "ERROR", error: error.message }),
    );
    socket.once("timeout", () =>
      finalizar({
        enviado: false,
        motivo: "TIMEOUT",
        error: "La impresora no respondió en el tiempo esperado",
      }),
    );

    socket.connect(puerto, host, () => {
      socket.write(buffer, () => {
        socket.end();
        finalizar({ enviado: true });
      });
    });
  });
}

export async function construirReciboDeDomicilio(domicilioId: number) {
  const domicilio = await prisma.domicilio.findUnique({
    where: { id: domicilioId },
    include: { cliente: { select: clientePublicoSelect }, items: true },
  });
  if (!domicilio) return null;

  const config = await getImpresoraConfig();
  const texto = construirReciboTexto(domicilio, config.anchoPapel, config.nombreNegocio);
  const html = reciboHtml(domicilio, config.anchoPapel, config.nombreNegocio);
  return { domicilio, config, texto, html };
}

export async function imprimirDomicilio(domicilioId: number) {
  const recibo = await construirReciboDeDomicilio(domicilioId);
  if (!recibo) return { encontrado: false as const };

  const resultado = await enviarTextoAImpresora(recibo.texto, recibo.config);
  return {
    encontrado: true as const,
    texto: recibo.texto,
    html: recibo.html,
    anchoPapel: recibo.config.anchoPapel,
    nombreNegocio: recibo.config.nombreNegocio,
    ...resultado,
  };
}

export async function probarImpresora() {
  const config = await getImpresoraConfig();
  const texto = [
    "LA MORDIDA",
    "PRUEBA DE IMPRESIÓN",
    "--------------------------------",
    "Si lees este mensaje, la",
    "impresora está bien configurada.",
    "--------------------------------",
    "Magangué, Bolívar",
  ].join("\n");

  const resultado = await enviarTextoAImpresora(texto, config);
  return { config, ...resultado };
}
