import { EMPTY_QUERY, QueryCache, type QuerySnapshot } from "./query-cache";
import { cachePolicy } from "./cache-policy";
import type { PersistentCache } from "./persistent-cache";
import { countPerformance } from "./performance-diagnostics";
import type { DirectoryUser } from "./admin-api";

type SavedQuery = { schema: 2; data: unknown; updatedAt: number };

export class AccountCache {
  private readonly memory: QueryCache;
  private account: string | null = null;
  private generation = 0;
  private readonly hydrating = new Map<string, Promise<void>>();

  constructor(private readonly storage: PersistentCache, private readonly now = () => Date.now()) {
    this.memory = new QueryCache(now);
  }
  activate(account: string) {
    if (this.account === account) return;
    this.generation++;
    this.memory.invalidate(undefined, true);
    this.hydrating.clear();
    this.account = account;
  }
  snapshot<T>(path: string): QuerySnapshot<T> {
    if (!this.account) return EMPTY_QUERY as QuerySnapshot<T>;
    const value = this.memory.snapshot<T>(`${this.account}\0${path}`);
    return value.data !== undefined && this.now() - value.updatedAt > cachePolicy(path).maxAgeMs ? EMPTY_QUERY as QuerySnapshot<T> : value;
  }
  subscribe(path: string, listener: () => void) {
    return this.memory.subscribe(`${this.account}\0${path}`, listener);
  }
  async read<T>(path: string, load: (signal: AbortSignal) => Promise<T>, signal?: AbortSignal, fresh = false): Promise<T> {
    const account = this.account;
    if (!account) throw new Error("Validate your administrator session before loading cached data.");
    signal?.throwIfAborted();
    const key = `${account}\0${path}`;
    const generation = this.generation;
    this.memory.ensure(key);
    const version = this.memory.snapshot(key).version;
    if (this.memory.snapshot(key).data === undefined && !this.memory.snapshot(key).fetching) {
      let pending = this.hydrating.get(key);
      if (!pending) {
        pending = this.storage.read(account, path).then((saved) => {
          if (this.generation !== generation || this.account !== account || this.memory.snapshot(key).version !== version || !saved.found) return;
          const value = saved.value as SavedQuery;
          if (value?.schema === 2 && Number.isFinite(value.updatedAt) && value.updatedAt <= this.now()) {
            if (this.memory.seed(key, value.data, value.updatedAt, cachePolicy(path))) countPerformance("cache.diskHit");
          }
        }).finally(() => { if (this.hydrating.get(key) === pending) this.hydrating.delete(key); });
        this.hydrating.set(key, pending);
      }
      await pending;
    }
    signal?.throwIfAborted();
    if (generation !== this.generation || account !== this.account) throw new DOMException("Cache identity changed.", "AbortError");
    return this.memory.read(key, async (requestSignal) => {
      const metadata = this.storage.read(account, path);
      const value = await load(requestSignal);
      requestSignal.throwIfAborted();
      const saved = await metadata;
      const payload: SavedQuery = { schema: 2, data: value, updatedAt: this.now() };
      if (JSON.stringify(payload).length <= 262_144)
        void this.storage.write(account, path, payload, saved.version).catch(() => {});
      return value;
    }, cachePolicy(path), signal, fresh);
  }
  async invalidate(path?: string, owner = this.account) {
    if (owner) await this.storage.invalidate(owner, path);
    this.memory.invalidate((key) => (!owner || key.startsWith(`${owner}\0`)) && (!path || key.endsWith(`\0${path}`)));
  }
  async invalidateResources(prefixes: string[], owner = this.account) {
    if (owner) {
      if (this.storage.invalidateMatching) await this.storage.invalidateMatching(owner, prefixes);
      else await this.storage.invalidate(owner);
    }
    this.memory.invalidate((key) => (!owner || key.startsWith(`${owner}\0`)) && prefixes.some((prefix) => key.split("\0")[1].startsWith(prefix)));
  }
  async clear() {
    const account = this.account;
    this.forget();
    await this.storage.invalidate(account || undefined);
  }
  dropMemory(path?: string, prefixes?: string[]) {
    this.memory.invalidate(path ? (key) => key.endsWith(`\0${path}`) : prefixes ? (key) => prefixes.some((prefix) => key.split("\0")[1].startsWith(prefix)) : undefined);
  }
  forget() {
    this.generation++;
    this.account = null;
    this.memory.invalidate(undefined, true);
    this.hydrating.clear();
  }
  diagnostics() { return this.memory.diagnostics(); }
  userPreview(email: string) {
    let user: DirectoryUser | undefined;
    this.memory.findData((data, updatedAt) => {
      if (this.now() - updatedAt > 300_000) return false;
      user = (data as { users?: DirectoryUser[] } | undefined)?.users?.find((item) => item.email === email);
      return !!user;
    });
    return user;
  }
  userEmail(uid: string) {
    let email: string | undefined;
    this.memory.findData((data) => {
      const value = data as { uid?: string; email?: string; users?: { uid?: string; email?: string }[] } | undefined;
      email = value?.uid === uid ? value.email : value?.users?.find((user) => user.uid === uid)?.email;
      return !!email;
    });
    return email;
  }
  get identity() { return this.account; }
}
