import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { googleConfig, isProd, siteUrl } from "@/lib/config";
import { randomId } from "@/lib/crypto";

/** Starts Google sign-in. */
export async function GET() {
  const g = googleConfig();
  if (!g) return NextResponse.redirect(`${siteUrl()}/login?error=google-off`);
  const state = randomId(24);
  (await cookies()).set("g_state", state, { httpOnly: true, secure: isProd, sameSite: "lax", path: "/", maxAge: 600 });
  const u = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  u.search = new URLSearchParams({
    client_id: g.clientId,
    redirect_uri: `${siteUrl()}/api/auth/google/callback`,
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
  }).toString();
  return NextResponse.redirect(u.toString());
}
