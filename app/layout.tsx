import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Inter } from "next/font/google";
import Link from "next/link";
import FlushOutbox from "@/components/FlushOutbox";
import ServiceWorker from "@/components/ServiceWorker";
import Track from "@/components/Track";
import { currentUser } from "@/lib/session";
import { SITE_NAME } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3200"),
  openGraph: { siteName: SITE_NAME, type: "website" },
  title: { default: `${SITE_NAME}: ride routes around Pune`, template: `%s · ${SITE_NAME}` },
  description: "Riding routes around Pune with the best stretch marked. Ride with Google Maps, check in and collect stamps.",
  manifest: "/manifest.webmanifest",
  // Listed by hand: setting icons here hides the tags Next would add for app/icon and app/apple-icon.
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon/192", type: "image/png", sizes: "192x192" },
    ],
    apple: "/apple-icon",
  },
};

export const viewport: Viewport = { themeColor: "#0b0e13", width: "device-width", initialScale: 1 };

// Self-hosted at build time, so fonts also work offline.
const display = Barlow_Condensed({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-display" });
const body = Inter({ subsets: ["latin"], variable: "--font-body" });

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser().catch(() => null);
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <header className="top">
          <nav>
            <Link href="/" className="brand">
              {SITE_NAME}
              <span>.</span>
            </Link>
            <Link href="/routes">Routes</Link>
            <Link href="/#pricing" className={user ? "wide-only" : undefined}>
              Pricing
            </Link>
            {user && <Link href="/passport">Passport</Link>}
            {user ? <Link href="/account">Account</Link> : <Link href="/login">Log in</Link>}
          </nav>
        </header>
        {children}
        <footer className="foot">
          <div>
            <span>
              © {new Date().getFullYear()} {SITE_NAME}
            </span>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <span>Map data © OpenStreetMap contributors (ODbL). Elevation: Open-Meteo (CC BY 4.0)</span>
          </div>
        </footer>
        <ServiceWorker />
        <Track />
        {user && <FlushOutbox owner={user.id} />}
      </body>
    </html>
  );
}
