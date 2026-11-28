import { ImageResponse } from "next/og";

/** The app icon as a PNG: the same drawing as public/icon.svg, full-bleed so phones can round it themselves. */
export function appIcon(size: number) {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#10141a" }}>
        <svg width={size} height={size} viewBox="0 0 64 64">
          <path d="M10 46c8-2 10-14 18-16s10 8 16 4 6-14 10-18" fill="none" stroke="#ff8a1f" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="54" cy="16" r="5" fill="#37c8ab" />
        </svg>
      </div>
    ),
    { width: size, height: size },
  );
}
