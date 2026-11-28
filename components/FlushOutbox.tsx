"use client";

import { useEffect } from "react";
import { flush } from "@/lib/offlineQueue";

/** Sends whatever is waiting on this phone, whichever page the rider opens first. */
export default function FlushOutbox({ owner }: { owner: string }) {
  useEffect(() => {
    const retry = () => void flush(owner);
    retry();
    addEventListener("online", retry);
    return () => removeEventListener("online", retry);
  }, [owner]);
  return null;
}
