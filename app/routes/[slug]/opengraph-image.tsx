import { notFound } from "next/navigation";
import { getRoute } from "@/lib/catalog";
import { OG_SIZE, routeOgImage } from "@/lib/rideCard";
import { SITE_NAME } from "@/lib/site";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = `${SITE_NAME} ride route`;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const route = getRoute((await params).slug);
  if (!route) notFound();
  return routeOgImage(route);
}
