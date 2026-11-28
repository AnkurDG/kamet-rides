"use client";

import { useEffect } from "react";

/** Registers the offline worker. It only stores pages a member saves, plus the app's own files. */
export default function ServiceWorker() {
  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}
