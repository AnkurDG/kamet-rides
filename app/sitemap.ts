import type { MetadataRoute } from "next";
import { openRoutes } from "@/lib/catalog";
import { siteUrl } from "@/lib/config";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  return ["", "/routes", ...openRoutes().map((r) => `/routes/${r.slug}`)].map((p) => ({ url: `${base}${p}` }));
}
