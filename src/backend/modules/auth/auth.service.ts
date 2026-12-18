import { cookies } from "next/headers";
import crypto from "crypto";

const COOKIE = "panel_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 12;
const MIN_SECRET_LENGTH = 16;
const MIN_PASSWORD_LENGTH = 6;
const WEAK_PASSWORDS = new Set([
  "admin123",
  "password",
  "12345678",
  "123456789",
  "cambia_esta_contrasena",
]);

type TokenPayload = { exp: number };

function getSecret() {
  const secret = process.env.PANEL_SECRET?.trim();
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new Error(`PANEL_SECRET no está configurado (mínimo ${MIN_SECRET_LENGTH} caracteres)`);
  }
  return secret;
}

function sign(payload: string) {
  return crypto.createHmac("sha256", getSecret()).update(payload).digest("base64url");
}

// Compara hashes de longitud fija para no filtrar información por tiempos.
function safeEqual(a: string, b: string) {
  const hashA = crypto.createHash("sha256").update(a).digest();
  const hashB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function isAuthConfigured() {
  const password = process.env.PANEL_PASSWORD?.trim();
  const secret = process.env.PANEL_SECRET?.trim();

  if (!password || password.length < MIN_PASSWORD_LENGTH) return false;
  if (WEAK_PASSWORDS.has(password)) return false;

  return Boolean(secret && secret.length >= MIN_SECRET_LENGTH);
}

export function isValidPassword(password: string) {
  const expected = process.env.PANEL_PASSWORD;
  if (!expected) return false;
  return safeEqual(password, expected);
}

export function makeToken() {
  const payload: TokenPayload = {
    exp: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${encoded}.${sign(encoded)}`;
}

export function verifyToken(token?: string | null) {
  if (!token) return false;
  try {
    const [encoded, signature] = token.split(".");
    if (!encoded || !signature) return false;
    if (!safeEqual(signature, sign(encoded))) return false;

    const data = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as TokenPayload;
    return typeof data.exp === "number" && Number.isFinite(data.exp) && data.exp > Date.now();
  } catch {
    return false;
  }
}

export async function isAuthed() {
  // En Next 15 `cookies()` es asíncrono (API de request dinámica).
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  return verifyToken(token);
}

function isSecureRequest(req?: Request) {
  const override = process.env.PANEL_COOKIE_SECURE;
  if (override === "true") return true;
  if (override === "false") return false;

  // "auto": Secure solo si la petición llega por HTTPS (directa o vía proxy).
  if (!req) return process.env.NODE_ENV === "production";

  const proto = req.headers.get("x-forwarded-proto")?.split(",")[0].trim();
  if (proto) return proto === "https";

  try {
    return new URL(req.url).protocol === "https:";
  } catch {
    return false;
  }
}

export function sessionCookieOptions(req?: Request) {
  return {
    name: COOKIE,
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: isSecureRequest(req),
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}
