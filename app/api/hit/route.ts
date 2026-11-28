import { NextResponse } from "next/server";
import { clientIp, fail, overLimit, readJson, sameOrigin } from "@/lib/http";
import { hitField, recordHit } from "@/lib/stats";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Bad request", 403);
  const body = await readJson(req);
  const field = hitField(body.event, body.value);
  const bot = /bot|crawl|spider|preview|headless/i.test(req.headers.get("user-agent") ?? "");
  // Generous: mobile carriers put many riders behind one address.
  if (field && !bot && !(await overLimit(`hit:${clientIp(req)}`, 600, 3600))) await recordHit(field);
  return new NextResponse(null, { status: 204 });
}
