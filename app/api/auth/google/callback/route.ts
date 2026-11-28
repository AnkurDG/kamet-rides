import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { googleConfig, siteUrl } from "@/lib/config";
import { safeEqual } from "@/lib/crypto";
import { startSession } from "@/lib/session";
import { findOrCreateUser, normalizeEmail, saveUser } from "@/lib/users";

const back = (error: string) => NextResponse.redirect(`${siteUrl()}/login?error=${error}`);

export async function GET(req: Request) {
  const g = googleConfig();
  if (!g) return back("google-off");
  const params = new URL(req.url).searchParams;
  const jar = await cookies();
  const expected = jar.get("g_state")?.value;
  jar.delete("g_state");
  const state = params.get("state") ?? "";
  const code = params.get("code");
  if (!expected || !code || !safeEqual(state, expected)) return back("google-failed");

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: g.clientId,
        client_secret: g.clientSecret,
        redirect_uri: `${siteUrl()}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!tokenRes.ok) return back("google-failed");
    const { access_token } = (await tokenRes.json()) as { access_token?: string };
    const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${access_token}` },
      signal: AbortSignal.timeout(10_000),
    });
    if (!infoRes.ok) return back("google-failed");
    const info = (await infoRes.json()) as { sub?: string; email?: string; email_verified?: boolean; name?: string };
    const email = normalizeEmail(info.email);
    if (!email || info.email_verified !== true || !info.sub) return back("google-unverified");

    const user = await findOrCreateUser(email, { name: info.name?.slice(0, 80) });
    if (user.googleSub !== info.sub || (!user.name && info.name)) {
      user.googleSub = info.sub;
      user.name ??= info.name?.slice(0, 80);
      await saveUser(user);
    }
    await startSession(user.id);
    return NextResponse.redirect(`${siteUrl()}/account`);
  } catch {
    return back("google-failed");
  }
}
