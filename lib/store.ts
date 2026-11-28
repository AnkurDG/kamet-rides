import { Redis } from "@upstash/redis";
import fs from "node:fs";
import path from "node:path";

export interface Store {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown, ttlSec?: number): Promise<void>;
  /** Sets only when the key does not exist. Returns true when it was set. */
  setIfAbsent(key: string, value: unknown): Promise<boolean>;
  del(key: string): Promise<void>;
  incr(key: string, ttlSec: number): Promise<number>;
  push(listKey: string, value: unknown): Promise<void>;
  list<T>(listKey: string, limit: number): Promise<T[]>;
  /** Removes every item equal to this value. */
  listRemove(listKey: string, value: unknown): Promise<void>;
  hget<T>(key: string, field: string): Promise<T | null>;
  hgetall<T>(key: string): Promise<Record<string, T>>;
  hset(key: string, field: string, value: unknown): Promise<void>;
  /** Sets the field only when it does not exist. Returns true when it was set. */
  hsetnx(key: string, field: string, value: unknown): Promise<boolean>;
  hdel(key: string, ...fields: string[]): Promise<void>;
  /** Adds one to a counter in a hash. */
  hincr(key: string, field: string): Promise<void>;
}

function upstashEnv(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return url && token ? { url, token } : null;
}

function upstashStore(url: string, token: string): Store {
  const redis = new Redis({ url, token });
  return {
    async get<T>(key: string) {
      return (await redis.get<T>(key)) ?? null;
    },
    async set(key, value, ttlSec) {
      if (ttlSec) await redis.set(key, value, { ex: ttlSec });
      else await redis.set(key, value);
    },
    async setIfAbsent(key, value) {
      return (await redis.set(key, value, { nx: true })) === "OK";
    },
    async del(key) {
      await redis.del(key);
    },
    async incr(key, ttlSec) {
      // One transaction, so a counter can never be left without an expiry.
      const [, n] = await redis.multi().set(key, 0, { nx: true, ex: ttlSec }).incr(key).exec();
      return Number(n);
    },
    async push(listKey, value) {
      await redis.lpush(listKey, value);
    },
    async list<T>(listKey: string, limit: number) {
      return redis.lrange<T>(listKey, 0, limit - 1);
    },
    async listRemove(listKey, value) {
      await redis.lrem(listKey, 0, value);
    },
    async hget<T>(key: string, field: string) {
      return (await redis.hget<T>(key, field)) ?? null;
    },
    async hgetall<T>(key: string) {
      return ((await redis.hgetall(key)) ?? {}) as Record<string, T>;
    },
    async hset(key, field, value) {
      await redis.hset(key, { [field]: value });
    },
    async hsetnx(key, field, value) {
      return (await redis.hsetnx(key, field, value)) === 1;
    },
    async hdel(key, ...fields) {
      await redis.hdel(key, ...fields);
    },
    async hincr(key, field) {
      await redis.hincrby(key, field, 1);
    },
  };
}

interface FileShape {
  kv: Record<string, { v: unknown; exp: number | null }>;
  lists: Record<string, unknown[]>;
  hashes?: Record<string, Record<string, unknown>>;
}

/** JSON file store for local development. Not for serverless hosts, where the disk is read-only. */
function fileStore(): Store {
  const file = path.join(process.env.DATA_DIR || path.join(process.cwd(), ".data"), "store.json");
  const read = (): FileShape => {
    try {
      return JSON.parse(fs.readFileSync(file, "utf8")) as FileShape;
    } catch {
      return { kv: {}, lists: {} };
    }
  };
  const write = (d: FileShape) => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(d));
  };
  const live = (e: { v: unknown; exp: number | null } | undefined) => (e && (e.exp === null || e.exp > Date.now()) ? e : null);
  return {
    async get<T>(key: string) {
      const e = live(read().kv[key]);
      return e ? (e.v as T) : null;
    },
    async set(key, value, ttlSec) {
      const d = read();
      d.kv[key] = { v: value, exp: ttlSec ? Date.now() + ttlSec * 1000 : null };
      write(d);
    },
    async setIfAbsent(key, value) {
      const d = read();
      if (live(d.kv[key])) return false;
      d.kv[key] = { v: value, exp: null };
      write(d);
      return true;
    },
    async del(key) {
      const d = read();
      delete d.kv[key];
      delete d.lists[key];
      delete d.hashes?.[key];
      write(d);
    },
    async incr(key, ttlSec) {
      const d = read();
      const e = live(d.kv[key]);
      const n = (typeof e?.v === "number" ? e.v : 0) + 1;
      d.kv[key] = { v: n, exp: e?.exp ?? Date.now() + ttlSec * 1000 };
      write(d);
      return n;
    },
    async push(listKey, value) {
      const d = read();
      (d.lists[listKey] ??= []).unshift(value);
      write(d);
    },
    async list<T>(listKey: string, limit: number) {
      return (read().lists[listKey] ?? []).slice(0, limit) as T[];
    },
    async listRemove(listKey, value) {
      const d = read();
      const gone = JSON.stringify(value);
      if (d.lists[listKey]) d.lists[listKey] = d.lists[listKey].filter((v) => JSON.stringify(v) !== gone);
      write(d);
    },
    // Each of these reads and writes without awaiting in between, so one process cannot lose an update.
    async hget<T>(key: string, field: string) {
      const h = read().hashes?.[key];
      return h && Object.hasOwn(h, field) ? (h[field] as T) : null;
    },
    async hgetall<T>(key: string) {
      return (read().hashes?.[key] ?? {}) as Record<string, T>;
    },
    async hset(key, field, value) {
      const d = read();
      ((d.hashes ??= {})[key] ??= {})[field] = value;
      write(d);
    },
    async hsetnx(key, field, value) {
      const d = read();
      const h = ((d.hashes ??= {})[key] ??= {});
      if (Object.hasOwn(h, field)) return false;
      h[field] = value;
      write(d);
      return true;
    },
    async hdel(key, ...fields) {
      const d = read();
      const h = d.hashes?.[key];
      if (!h) return;
      for (const f of fields) delete h[f];
      write(d);
    },
    async hincr(key, field) {
      const d = read();
      const h = ((d.hashes ??= {})[key] ??= {});
      h[field] = (Number(h[field]) || 0) + 1;
      write(d);
    },
  };
}

let cached: Store | null = null;

export class StoreNotConfiguredError extends Error {
  constructor() {
    super("Storage is not configured. Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.");
  }
}

export function store(): Store {
  if (cached) return cached;
  const env = upstashEnv();
  if (env) cached = upstashStore(env.url, env.token);
  else if (!process.env.VERCEL) cached = fileStore();
  else throw new StoreNotConfiguredError();
  return cached;
}
