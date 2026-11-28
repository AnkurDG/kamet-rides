import { appIcon } from "@/lib/appIcon";

const SIZES = [192, 512];

export const contentType = "image/png";

export function generateImageMetadata() {
  return SIZES.map((s) => ({ id: String(s), size: { width: s, height: s }, contentType }));
}

export default async function Icon({ id }: { id: Promise<string | number> }) {
  const size = Number(await id);
  return appIcon(SIZES.includes(size) ? size : SIZES[0]);
}
