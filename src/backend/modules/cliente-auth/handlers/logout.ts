import { NextResponse } from "next/server";
import { clienteCookieOptions } from "@/backend/modules/cliente-auth/cliente-auth.service";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  const opts = clienteCookieOptions();
  res.cookies.set(opts.name, "", { ...opts, maxAge: 0 });
  return res;
}
