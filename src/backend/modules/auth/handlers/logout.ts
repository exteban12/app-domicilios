import { NextResponse } from "next/server";
import { sessionCookieOptions } from "@/backend/modules/auth/auth.service";

export async function POST(req: Request) {
  const res = NextResponse.json({ ok: true });
  const opts = sessionCookieOptions(req);
  res.cookies.set(opts.name, "", { ...opts, maxAge: 0 });
  return res;
}
