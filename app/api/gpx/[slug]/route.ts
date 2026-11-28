import { getRiddenRoute } from "@/lib/catalog";
import { fail } from "@/lib/http";
import { currentUser } from "@/lib/session";
import { SITE_NAME } from "@/lib/site";
import { isMember } from "@/lib/users";

const x = (s: string) => s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const route = getRiddenRoute((await params).slug);
  if (!route) return fail("Not found", 404);
  const user = await currentUser();
  if (!user) return fail("Log in first.", 401);
  if (!isMember(user)) return fail("GPX is for members.", 403);

  const wpts = route.roadbook.pois
    .map((p) => `  <wpt lat="${p.at[1]}" lon="${p.at[0]}"><name>${x(p.name)}</name><type>${p.kind}</type></wpt>`)
    .join("\n");
  const trk = route.geo.line.map(([lon, lat]) => `      <trkpt lat="${lat}" lon="${lon}"/>`).join("\n");
  const gpx = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="${x(SITE_NAME)}" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata><name>${x(route.title)}</name><desc>Draft route from OpenStreetMap data. Check on the ground.</desc></metadata>
${wpts}
  <trk><name>${x(route.title)}</name><trkseg>
${trk}
  </trkseg></trk>
</gpx>
`;
  return new Response(gpx, {
    headers: {
      "Content-Type": "application/gpx+xml",
      "Content-Disposition": `attachment; filename="${route.slug}.gpx"`,
      "Cache-Control": "private, no-store",
    },
  });
}
