import type { MetadataRoute } from "next";
import { riddenRoutes } from "@/lib/catalog";
import { siteUrl } from "@/lib/config";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  return ["", "/routes", ...riddenRoutes().map((r) => `/routes/${r.slug}`)].map((p) => ({ url: `${base}${p}` }));
}
