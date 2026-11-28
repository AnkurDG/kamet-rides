import { adminEmails } from "@/lib/config";
import { fail } from "@/lib/http";
import { currentUser } from "@/lib/session";
import { waitlistCsv, waitlistEntries } from "@/lib/waitlist";

/** The waitlist as a spreadsheet. Admins only. */
export async function GET() {
  const user = await currentUser();
  if (!user || !adminEmails().has(user.email)) return fail("Not found", 404);
  return new Response(waitlistCsv(await waitlistEntries()), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="waitlist.csv"',
      "Cache-Control": "private, no-store",
    },
  });
}
