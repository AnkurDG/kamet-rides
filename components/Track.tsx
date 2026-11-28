"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Counts a page view or a tap. Never gets in the rider's way. */
export function hit(event: "view" | "maps", value: string) {
  try {
    navigator.sendBeacon("/api/hit", JSON.stringify({ event, value }));
  } catch {
    // Counting is optional.
  }
}

export default function Track() {
  const path = usePathname();
  useEffect(() => {
    // Not in development, so local work does not mix into the numbers.
    if (process.env.NODE_ENV === "production") hit("view", path);
  }, [path]);
  return null;
}
