import { cookies } from "next/headers";
import crypto from "crypto";
import type { Cliente } from "@prisma/client";
import { prisma } from "@/backend/core/db";

const COOKIE = "cliente_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
const MIN_SECRET_LENGTH = 16;

type TokenPayload = { cid: number; exp: number };

function getSecret() {
  const secret = process.env.PANEL_SECRET?.trim();
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new Error(`PANEL_SECRET no está configurado (mínimo ${MIN_SECRET_LENGTH} caracteres)`);
  }
  return secret;
}

function sign(value: string) {
  return crypto.createHmac("sha256", getSecret()).update(value).digest("base64url");
}

function safeEqual(a: string, b: string) {
  const hashA = crypto.createHash("sha256").update(a).digest();
  const hashB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string | null | undefined) {
  if (!stored) return false;
  const [algo, salt, hash] = stored.split("$");
  if (algo !== "scrypt" || !salt || !hash) return false;
  try {
    const candidate = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(hash, "hex");
    return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
  } catch {
    return false;
  }
}

export function makeClienteToken(clienteId: number) {
  const payload: TokenPayload = {
    cid: clienteId,
    exp: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${encoded}.${sign(encoded)}`;
}

export function verifyClienteToken(token?: string | null): number | null {
  if (!token) return null;
  try {
    const [encoded, signature] = token.split(".");
    if (!encoded || !signature) return null;
    if (!safeEqual(signature, sign(encoded))) return null;
    const data = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as TokenPayload;
    if (!Number.isInteger(data.cid) || typeof data.exp !== "number") return null;
    if (data.exp <= Date.now()) return null;
    return data.cid;
  } catch {
    return null;
  }
}

export async function getClienteActual() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  const id = verifyClienteToken(token);
  if (!id) return null;
  return prisma.cliente.findUnique({ where: { id } });
}

function isSecureRequest(req?: Request) {
  const override = process.env.PANEL_COOKIE_SECURE;
  if (override === "true") return true;
  if (override === "false") return false;
  if (!req) return process.env.NODE_ENV === "production";
  const proto = req.headers.get("x-forwarded-proto")?.split(",")[0].trim();
  if (proto) return proto === "https";
  try {
    return new URL(req.url).protocol === "https:";
  } catch {
    return false;
  }
}

export function clienteCookieOptions(req?: Request) {
  return {
    name: COOKIE,
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: isSecureRequest(req),
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

export type ClientePublico = Omit<Cliente, "passwordHash">;

export function toClientePublico(cliente: Cliente): ClientePublico {
  const { passwordHash: _passwordHash, ...publico } = cliente;
  return publico;
}
