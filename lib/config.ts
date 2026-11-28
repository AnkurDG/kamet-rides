// Server-only configuration. Never import this from a client component.

export const isProd = process.env.NODE_ENV === "production";

function intEnv(name: string, fallback: number, min: number, max: number): number {
  const n = Number.parseInt(process.env[name] ?? "", 10);
  return Number.isFinite(n) && n >= min && n <= max ? n : fallback;
}

export const PRICE_INR = intEnv("PRICE_INR", 99, 1, 5000);

export function tokenSecret(): string {
  const s = process.env.TOKEN_SECRET;
  if (s && s.length >= 32) return s;
  if (isProd) throw new Error("TOKEN_SECRET must be set to at least 32 characters in production");
  return "dev-only-secret-not-for-production-use-0000";
}

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3200").replace(/\/+$/, "");
}

export function googleConfig(): { clientId: string; clientSecret: string } | null {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

export function emailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

/** Emails treated as members before payments exist. */
export function memberEmails(): Set<string> {
  return new Set(
    (process.env.MEMBER_EMAILS ?? "")
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  );
}

/** Emails allowed to approve rider reports. */
export function adminEmails(): Set<string> {
  return new Set(
    (process.env.ADMIN_EMAILS ?? "")
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  );
}

export const LIMITS = {
  reportsPerUserDay: 10,
  confirmsPerUserHour: 30,
  checkinsPerUserDay: 15,
  // Tight limits are per email and IP, so a stranger cannot lock a rider out.
  // The per-email caps are a looser backstop against many IPs.
  codeRequestsPerEmailIpHour: 5,
  codeRequestsPerEmailHour: 20,
  codeRequestsPerIpHour: 20,
  codeChecksPerEmailIp10Min: 8,
  codeChecksPerEmail10Min: 40,
  passwordTriesPerEmailIp15Min: 8,
  passwordTriesPerEmail15Min: 40,
  passwordTriesPerIp15Min: 30,
  waitlistPerIpHour: 10,
};
