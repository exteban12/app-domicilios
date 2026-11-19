import { NextResponse } from "next/server";

export function getClientIp(req: Request) {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip")?.trim() || "local";
}

export type JsonBodyResult =
  | { ok: true; data: unknown }
  | { ok: false; status: number; error: string };

export async function parseJsonBody(req: Request, maxBytes = 10_000): Promise<JsonBodyResult> {
  const raw = await req.text();

  if (Buffer.byteLength(raw, "utf8") > maxBytes) {
    return { ok: false, status: 413, error: "Cuerpo de la petición demasiado grande" };
  }
  if (!raw.trim()) return { ok: true, data: {} };

  try {
    return { ok: true, data: JSON.parse(raw) };
  } catch {
    return { ok: false, status: 400, error: "JSON inválido" };
  }
}

export function jsonError(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}
