import { isProd } from "./config";
import { SITE_NAME } from "./site";

/** Sends through Resend when RESEND_API_KEY and EMAIL_FROM are set. Otherwise returns false. */
export async function sendEmail(args: { to: string; subject: string; text: string }): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [args.to], subject: args.subject, text: args.text }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.warn(`[email] send failed with status ${res.status}`);
    return res.ok;
  } catch (err) {
    console.warn("[email] send failed:", err instanceof Error ? err.message : err);
    return false;
  }
}

/** Sends a sign-in code. In development without Resend, prints it to the server console instead. */
export async function sendLoginCode(to: string, code: string): Promise<boolean> {
  const sent = await sendEmail({
    to,
    subject: `${code} is your ${SITE_NAME} code`,
    text: `Your ${SITE_NAME} sign-in code is ${code}.\n\nIt works for 10 minutes. If you did not ask for it, ignore this email.`,
  });
  if (sent) return true;
  if (!isProd) {
    console.log(`[dev] sign-in code for ${to}: ${code}`);
    return true;
  }
  return false;
}
