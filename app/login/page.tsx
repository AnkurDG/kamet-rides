import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LoginForm from "@/components/LoginForm";
import { emailLoginOn, googleConfig } from "@/lib/config";
import { currentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Log in" };

const ERRORS: Record<string, string> = {
  "google-off": "Google sign-in is not set up yet.",
  "google-failed": "Google sign-in did not finish. Try again.",
  "google-unverified": "That Google account has no verified email.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const { error, next } = await searchParams;
  const safeNext = next && /^\/[a-z0-9/_-]*$/i.test(next) && !next.startsWith("//") ? next : "/";
  if (await currentUser()) redirect(safeNext);
  return (
    <main style={{ maxWidth: 420 }}>
      <h1>Log in or sign up</h1>
      <p className="dim" style={{ marginTop: 6 }}>
        One account for routes, road books and offline maps.
      </p>
      {error && ERRORS[error] && <p className="error" style={{ marginTop: 12 }}>{ERRORS[error]}</p>}
      <LoginForm google={Boolean(googleConfig())} emailLogin={emailLoginOn()} next={safeNext} />
    </main>
  );
}
