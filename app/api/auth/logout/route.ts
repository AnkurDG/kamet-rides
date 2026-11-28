import { NextResponse } from "next/server";
import { fail, sameOrigin } from "@/lib/http";
import { endSession } from "@/lib/session";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Bad request", 403);
  await endSession();
  return NextResponse.json({ ok: true });
}
