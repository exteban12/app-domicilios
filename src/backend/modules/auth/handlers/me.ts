import { NextResponse } from "next/server";
import { isAuthed } from "@/backend/modules/auth/auth.service";

export async function GET() {
  return NextResponse.json(
    { authed: isAuthed() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
