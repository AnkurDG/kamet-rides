// Server-only. Draws the ride card and the link-preview picture from one set of parts.
import { ImageResponse } from "next/og";
import { CARD_H, CARD_W, PHOTO_H, PHOTO_Y } from "./cardLayout";
import { cumulativeKm, type LonLat } from "./geo";
import type { Route } from "./routes";
import { SITE_NAME } from "./site";

const BG = "#0b0e13";
const TEXT = "#f1f4f8";
const DIM = "#8e9bad";
const GO = "#ff7a1a";
const HL = "#ffd23f";

export const CARD_SIZE = { width: CARD_W, height: CARD_H };
export const OG_SIZE = { width: 1200, height: 630 };

/** The route line, with the best stretch drawn over it. */
function RouteLine({ route, width, height, thin = 1 }: { route: Route; width: number; height: number; thin?: number }) {
  const { line } = route.geo;
  const K = Math.cos((line[0][1] * Math.PI) / 180);
  const pts = line.map(([lon, lat]: LonLat) => [lon * K, -lat] as const);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  const w = Math.max(...xs) - x0 || 1;
  const h = Math.max(...ys) - y0 || 1;
  const pad = 30 / thin;
  const s = Math.min((width - 2 * pad) / w, (height - 2 * pad) / h);
  const P = (p: readonly [number, number]) => [(p[0] - x0) * s + (width - w * s) / 2, (p[1] - y0) * s + (height - h * s) / 2];
  const d = (list: (readonly [number, number])[]) => "M" + list.map((p) => P(p).map((v) => v.toFixed(1)).join(" ")).join("L");
  const cum = cumulativeKm(line, route.kmOneWay);
  const seg = pts.filter((_, i) => cum[i] >= route.highlight.fromKm && cum[i] <= route.highlight.toKm);
  const [sx, sy] = P(pts[0]);
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <path d={d(pts)} fill="none" stroke={GO} strokeWidth={9 / thin} strokeLinecap="round" strokeLinejoin="round" />
      {seg.length > 1 && <path d={d(seg)} fill="none" stroke={HL} strokeWidth={20 / thin} strokeLinecap="round" strokeLinejoin="round" />}
      <circle cx={sx} cy={sy} r={13 / thin} fill={TEXT} />
    </svg>
  );
}

const stretchKm = (r: Route) => `${Math.round(r.highlight.toKm - r.highlight.fromKm)} km`;

export interface CardRider {
  /** Already formatted. */
  date: string;
  bike?: string;
  /** Only ever true when this rider has a verified stamp for this route. */
  verified: boolean;
}

function Badge({ verified }: { verified: boolean }) {
  return (
    <div
      style={{
        display: "flex",
        fontSize: 32,
        padding: "10px 28px",
        borderRadius: 99,
        border: `3px solid ${verified ? HL : DIM}`,
        background: verified ? HL : BG,
        color: verified ? "#1a1400" : DIM,
      }}
    >
      {verified ? "Verified ride" : "Ride card"}
    </div>
  );
}

/**
 * The card with a see-through band for the rider's own photo (see cardLayout.ts), and a small route map in its corner.
 * The phone draws the photo underneath, so the photo is never uploaded.
 */
function photoCard(route: Route, rider: CardRider, headers?: Record<string, string>) {
  const block = { display: "flex", flexDirection: "column" as const, background: BG, padding: "0 70px" };
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", color: TEXT }}>
        <div style={{ ...block, height: PHOTO_Y, paddingTop: 70 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", fontSize: 40 }}>{SITE_NAME}</div>
            <Badge verified={rider.verified} />
          </div>
          <div style={{ display: "flex", fontSize: 68, lineHeight: 1.1, marginTop: 44 }}>{route.title}</div>
        </div>
        <div style={{ display: "flex", height: PHOTO_H, alignItems: "flex-end", justifyContent: "flex-end", padding: 24 }}>
          <div style={{ display: "flex", background: "rgba(11,14,19,0.78)", borderRadius: 20 }}>
            <RouteLine route={route} width={300} height={220} thin={2} />
          </div>
        </div>
        <div style={{ ...block, flexGrow: 1, paddingTop: 36, paddingBottom: 60 }}>
          <div style={{ display: "flex", color: HL, fontSize: 32 }}>{`Best stretch · ${stretchKm(route)}`}</div>
          <div style={{ display: "flex", fontSize: 44, marginTop: 8 }}>{route.highlight.name}</div>
          <div style={{ display: "flex", justifyContent: "space-between", color: DIM, fontSize: 32, marginTop: "auto", borderTop: "2px solid #263040", paddingTop: 24 }}>
            <div style={{ display: "flex" }}>{rider.date}</div>
            <div style={{ display: "flex" }}>{rider.bike ?? ""}</div>
          </div>
        </div>
      </div>
    ),
    { ...CARD_SIZE, headers },
  );
}

export function rideCardImage(route: Route, rider: CardRider, headers?: Record<string, string>, photo = false) {
  if (photo) return photoCard(route, rider, headers);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: BG, color: TEXT, padding: 70 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", fontSize: 40 }}>{SITE_NAME}</div>
          <Badge verified={rider.verified} />
        </div>
        <div style={{ display: "flex", fontSize: 80, lineHeight: 1.1, marginTop: 50 }}>{route.title}</div>
        <div style={{ display: "flex", flexGrow: 1, alignItems: "center", justifyContent: "center" }}>
          <RouteLine route={route} width={940} height={660} />
        </div>
        <div style={{ display: "flex", color: HL, fontSize: 32 }}>{`Best stretch · ${stretchKm(route)}`}</div>
        <div style={{ display: "flex", fontSize: 44, marginTop: 8 }}>{route.highlight.name}</div>
        <div style={{ display: "flex", justifyContent: "space-between", color: DIM, fontSize: 32, marginTop: 36, borderTop: "2px solid #263040", paddingTop: 28 }}>
          <div style={{ display: "flex" }}>{rider.date}</div>
          <div style={{ display: "flex" }}>{rider.bike ?? ""}</div>
        </div>
      </div>
    ),
    { ...CARD_SIZE, headers },
  );
}

/** The picture WhatsApp and others show for a route link. */
export function routeOgImage(route: Route) {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: BG, color: TEXT, padding: 60 }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: route.ridden ? 520 : 1080 }}>
          <div style={{ display: "flex", fontSize: 34 }}>{SITE_NAME}</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 68, lineHeight: 1.1 }}>{route.title}</div>
            <div style={{ display: "flex", color: DIM, fontSize: 28, marginTop: 18 }}>{route.region}</div>
          </div>
          {route.ridden ? (
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", color: HL, fontSize: 28 }}>{`Best stretch · ${stretchKm(route)}`}</div>
              <div style={{ display: "flex", fontSize: 32, marginTop: 6 }}>{route.highlight.name}</div>
            </div>
          ) : (
            <div style={{ display: "flex", color: HL, fontSize: 36 }}>Coming soon</div>
          )}
        </div>
        {route.ridden && (
          <div style={{ display: "flex", flexGrow: 1, alignItems: "center", justifyContent: "center" }}>
            <RouteLine route={route} width={540} height={500} />
          </div>
        )}
      </div>
    ),
    OG_SIZE,
  );
}
