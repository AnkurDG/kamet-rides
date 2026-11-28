// Browser only. Things riders submit with no signal wait here and are sent when the phone is back online.
// Each item remembers who made it, so it is never sent under another account on a shared phone.

interface Item {
  url: string;
  owner: string;
  body: Record<string, unknown>;
}

const KEY = "rr-outbox";

function read(): Item[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as Item[];
  } catch {
    return [];
  }
}

function write(items: Item[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
    return true;
  } catch {
    return false; // storage blocked
  }
}

export type SendResult = { state: "sent"; data: Record<string, unknown> } | { state: "refused"; error: string } | { state: "later" };

async function post(url: string, body: object): Promise<SendResult> {
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (res.ok) return { state: "sent", data };
    // 429 is a limit that passes, so the item waits instead of being thrown away.
    if (res.status >= 500 || res.status === 401 || res.status === 429) return { state: "later" };
    return { state: "refused", error: typeof data.error === "string" ? data.error : "Could not send." };
  } catch {
    return { state: "later" }; // no network
  }
}

/** Sends now, or keeps it for later. "lost" means no network and the phone would not store it. */
export async function submit(url: string, owner: string, body: Record<string, unknown>): Promise<SendResult | { state: "lost" }> {
  const res = await post(url, body);
  if (res.state !== "later") return res;
  return write([...read(), { url, owner, body }]) ? res : { state: "lost" };
}

export function waiting(owner: string, url: string): number {
  return read().filter((i) => i.owner === owner && i.url === url).length;
}

let flushing: Promise<void> | null = null;

/** Retries this rider's waiting items. Ones the server refuses are dropped. */
export function flush(owner: string): Promise<void> {
  flushing ??= (async () => {
    for (const item of read().filter((i) => i.owner === owner)) {
      if ((await post(item.url, item.body)).state === "later") continue;
      const done = JSON.stringify(item);
      write(read().filter((i) => JSON.stringify(i) !== done));
    }
  })().finally(() => {
    flushing = null;
  });
  return flushing;
}
