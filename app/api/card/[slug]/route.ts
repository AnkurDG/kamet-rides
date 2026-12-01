import { getRiddenRoute } from "@/lib/catalog";
import { getCheckin } from "@/lib/checkins";
import { fail } from "@/lib/http";
import { rideCardImage } from "@/lib/rideCard";
import { todayIst } from "@/lib/roadStates";
import { dayText } from "@/lib/season";
import { currentUser } from "@/lib/session";
import { getStamps } from "@/lib/stamps";

/** The rider's card for a route, as a PNG. "Verified ride" comes only from the stored stamp. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const route = getRiddenRoute((await params).slug);
  if (!route) return fail("Not found", 404);
  const user = await currentUser();
  const stamp = user ? (await getStamps(user.id))[route.slug] : undefined;
  const claim = user && !stamp ? await getCheckin(route.slug, user.id) : null;
  return rideCardImage(
    route,
    { date: dayText(stamp?.last ?? claim?.rodeOn ?? todayIst()), bike: user?.waitlist?.bike, verified: Boolean(stamp) },
    { "Cache-Control": "private, no-store" },
    new URL(req.url).searchParams.get("photo") === "1",
  );
}
