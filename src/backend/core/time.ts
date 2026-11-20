/**
 * Utilidades de fecha con zona horaria explícita.
 *
 * El restaurante opera en Colombia (UTC-5), pero el servidor puede estar en
 * cualquier zona (o en UTC). Nunca se debe usar `toISOString()` para decidir el
 * día de un reporte: eso devuelve la fecha en UTC y desfasa los pedidos de la
 * noche al día siguiente.
 */

export const APP_TIME_ZONE = process.env.APP_TIME_ZONE?.trim() || "America/Bogota";

type DateParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

function partsFormatter(timeZone: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function zonedParts(date: Date, timeZone: string): DateParts {
  const values: Record<string, string> = {};
  for (const part of partsFormatter(timeZone).formatToParts(date)) {
    if (part.type !== "literal") values[part.type] = part.value;
  }
  return {
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
    hour: Number(values.hour),
    minute: Number(values.minute),
    second: Number(values.second),
  };
}

function offsetMs(date: Date, timeZone: string) {
  const p = zonedParts(date, timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  // Se descartan milisegundos para comparar contra el instante exacto.
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/** Convierte una fecha/hora "de pared" en la zona indicada al instante UTC. */
export function zonedDateTimeToUtc(
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
  second = 0,
  ms = 0,
  timeZone: string = APP_TIME_ZONE,
) {
  const wallClock = Date.UTC(year, month - 1, day, hour, minute, second, ms);
  let utc = wallClock;

  // Dos iteraciones bastan para resolver el offset, incluso en cambios de hora.
  for (let i = 0; i < 3; i++) {
    const next = wallClock - offsetMs(new Date(utc), timeZone);
    if (next === utc) break;
    utc = next;
  }

  return new Date(utc);
}

export function startOfDay(date: Date, timeZone: string = APP_TIME_ZONE) {
  const p = zonedParts(date, timeZone);
  return zonedDateTimeToUtc(p.year, p.month, p.day, 0, 0, 0, 0, timeZone);
}

export function endOfDay(date: Date, timeZone: string = APP_TIME_ZONE) {
  const p = zonedParts(date, timeZone);
  return zonedDateTimeToUtc(p.year, p.month, p.day, 23, 59, 59, 999, timeZone);
}

/** Igual que startOfDay, pero desplazado N días (negativo = pasado). */
export function startOfDayOffset(date: Date, days: number, timeZone: string = APP_TIME_ZONE) {
  const p = zonedParts(date, timeZone);
  return zonedDateTimeToUtc(p.year, p.month, p.day + days, 0, 0, 0, 0, timeZone);
}

export function startOfMonth(date: Date, timeZone: string = APP_TIME_ZONE) {
  const p = zonedParts(date, timeZone);
  return zonedDateTimeToUtc(p.year, p.month, 1, 0, 0, 0, 0, timeZone);
}

/** Clave `YYYY-MM-DD` según el calendario local de la zona. */
export function formatDateKey(date: Date, timeZone: string = APP_TIME_ZONE) {
  const p = zonedParts(date, timeZone);
  return `${p.year.toString().padStart(4, "0")}-${p.month
    .toString()
    .padStart(2, "0")}-${p.day.toString().padStart(2, "0")}`;
}

export function isValidDateOnly(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const probe = new Date(Date.UTC(year, month - 1, day));

  return (
    probe.getUTCFullYear() === year &&
    probe.getUTCMonth() === month - 1 &&
    probe.getUTCDate() === day
  );
}

/** Rango [00:00, 23:59:59.999] local para una fecha `YYYY-MM-DD`. */
export function dateOnlyRange(
  value: string,
  timeZone: string = APP_TIME_ZONE,
): { from: Date; to: Date } | null {
  if (!isValidDateOnly(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  return {
    from: zonedDateTimeToUtc(year, month, day, 0, 0, 0, 0, timeZone),
    to: zonedDateTimeToUtc(year, month, day, 23, 59, 59, 999, timeZone),
  };
}
