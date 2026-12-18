/**
 * Tarifas de domicilio según el barrio (Magangué, Bolívar).
 *
 * El barrio se detecta automáticamente en la dirección y las indicaciones del
 * cliente. Después de las 10:00 p. m. (hora del restaurante) aplica la tarifa
 * nocturna de $5.000. Si no se reconoce el barrio, se usa la tarifa general de
 * $4.000 para que el pedido no quede sin costo de domicilio.
 */

export type ZonaDomicilio = "zona1" | "zona2" | "sin_zona";

export type BarrioDomicilio = {
  nombre: string;
  zona: Exclude<ZonaDomicilio, "sin_zona">;
  tarifa: number;
  alias: string[];
};

export const HORA_INICIO_NOCTURNA = 22;
export const TARIFA_NOCTURNA = 5000;
export const TARIFA_POR_DEFECTO = 4000;
export const ZONA_HORARIA_POR_DEFECTO = "America/Bogota";

export const BARRIOS_DOMICILIO: BarrioDomicilio[] = [
  // Zona 1: $3.000
  { nombre: "Florida", zona: "zona1", tarifa: 3000, alias: ["florida", "la florida"] },
  { nombre: "San Martín", zona: "zona1", tarifa: 3000, alias: ["san martin"] },
  {
    nombre: "Monte Carlos",
    zona: "zona1",
    tarifa: 3000,
    alias: ["monte carlos", "montecarlos", "monte carlo", "montecarlo"],
  },
  { nombre: "San Markanda", zona: "zona1", tarifa: 3000, alias: ["san markanda", "san marcanda"] },
  { nombre: "Villa Sol", zona: "zona1", tarifa: 3000, alias: ["villa sol"] },

  // Zona 2: $4.000
  { nombre: "Sur", zona: "zona2", tarifa: 4000, alias: ["sur"] },
  { nombre: "Giraldo", zona: "zona2", tarifa: 4000, alias: ["giraldo"] },
  { nombre: "San Pablo", zona: "zona2", tarifa: 4000, alias: ["san pablo"] },
  { nombre: "Nueva Colombia", zona: "zona2", tarifa: 4000, alias: ["nueva colombia"] },
  { nombre: "Versalles", zona: "zona2", tarifa: 4000, alias: ["versalles"] },
  { nombre: "Belisario", zona: "zona2", tarifa: 4000, alias: ["belisario"] },
  { nombre: "El Prado", zona: "zona2", tarifa: 4000, alias: ["el prado", "prado"] },
  { nombre: "Cristo Prado", zona: "zona2", tarifa: 4000, alias: ["cristo prado", "cristoprado"] },
];

const ALIAS_ORDENADOS = BARRIOS_DOMICILIO.flatMap((barrio) =>
  barrio.alias.map((alias) => ({ barrio, alias })),
).sort((a, b) => b.alias.length - a.alias.length);

/** Minúsculas, sin tildes y con espacios simples para comparar nombres de barrio. */
export function normalizarTexto(value: string | null | undefined) {
  return (value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function contieneFrase(textoNormalizado: string, frase: string) {
  return ` ${textoNormalizado} `.includes(` ${frase} `);
}

/** Busca el barrio en uno o varios textos (dirección, indicaciones, etc.). */
export function detectarBarrio(
  ...textos: Array<string | null | undefined>
): BarrioDomicilio | null {
  const normalizado = textos.map(normalizarTexto).filter(Boolean).join(" ");
  if (!normalizado) return null;

  for (const { barrio, alias } of ALIAS_ORDENADOS) {
    if (contieneFrase(normalizado, alias)) return barrio;
  }
  return null;
}

/** Indica si la fecha/hora ya está en tarifa nocturna (10:00 p. m. o más). */
export function esTarifaNocturna(
  fecha: Date = new Date(),
  timeZone: string = ZONA_HORARIA_POR_DEFECTO,
) {
  try {
    const partes = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      hour: "2-digit",
    }).formatToParts(fecha);
    const hora = Number(partes.find((parte) => parte.type === "hour")?.value ?? "0");
    return hora >= HORA_INICIO_NOCTURNA;
  } catch {
    return fecha.getHours() >= HORA_INICIO_NOCTURNA;
  }
}

export type OpcionesCostoDomicilio = {
  direccion?: string | null;
  indicaciones?: string | null;
  fecha?: Date;
  timeZone?: string;
};

export type CostoDomicilio = {
  barrio: string | null;
  zona: ZonaDomicilio;
  tarifaBase: number;
  tarifa: number;
  nocturna: boolean;
};

export function calcularCostoDomicilio({
  direccion,
  indicaciones,
  fecha = new Date(),
  timeZone = ZONA_HORARIA_POR_DEFECTO,
}: OpcionesCostoDomicilio): CostoDomicilio {
  const encontrado = detectarBarrio(direccion, indicaciones);
  const zona: ZonaDomicilio = encontrado?.zona ?? "sin_zona";
  const tarifaBase = encontrado?.tarifa ?? TARIFA_POR_DEFECTO;
  const nocturna = esTarifaNocturna(fecha, timeZone);
  const tarifa = nocturna ? TARIFA_NOCTURNA : tarifaBase;

  return {
    barrio: encontrado?.nombre ?? null,
    zona,
    tarifaBase,
    tarifa,
    nocturna,
  };
}
