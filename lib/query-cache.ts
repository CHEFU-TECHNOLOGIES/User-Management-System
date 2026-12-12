import type { CachePolicy } from "./cache-policy";
import { countPerformance } from "./performance-diagnostics";

export type QuerySnapshot<T = unknown> = {
    data: T | undefined; error: unknown; fetching: boolean; updatedAt: number; version: number;
};
export const EMPTY_QUERY: QuerySnapshot = Object.freeze({
    data: undefined, error: null, fetching: false, updatedAt: 0, version: 0,
});
type Entry = {
    snapshot: QuerySnapshot; signature?: string; bytes: number; stale: boolean;
    promise?: Promise<unknown>; controller?: AbortController; consumers: number; errorAt: number;
};

export class QueryCache {
    private readonly entries = new Map<string, Entry>();
    private readonly listeners = new Map<string, Set<() => void>>();
    constructor(private readonly now = () => Date.now(), private readonly maxEntries = 128, private readonly maxBytes = 4_194_304) {}
    ensure(key: string) {
        if (!this.entries.has(key)) this.entries.set(key, { snapshot: EMPTY_QUERY, stale: false, bytes: 0, consumers: 0, errorAt: 0 });
        this.trim();
    }
    findData(predicate: (data: unknown, updatedAt: number) => boolean) {
        for (const entry of this.entries.values()) if (predicate(entry.snapshot.data, entry.snapshot.updatedAt)) return entry.snapshot.data;
    }

    snapshot<T>(key: string): QuerySnapshot<T> {
        return (this.entries.get(key)?.snapshot || EMPTY_QUERY) as QuerySnapshot<T>;
    }
    subscribe(key: string, listener: () => void) {
        const group = this.listeners.get(key) || new Set();
        group.add(listener);
        this.listeners.set(key, group);
        return () => { group.delete(listener); if (!group.size) this.listeners.delete(key); };
    }
    private publish(key: string, entry: Entry, patch: Partial<QuerySnapshot>) {
        entry.snapshot = { ...entry.snapshot, ...patch };
        for (const listener of this.listeners.get(key) || []) listener();
    }
    seed(key: string, data: unknown, updatedAt: number, policy: CachePolicy) {
        let entry = this.entries.get(key);
        if (!entry) {
            entry = { snapshot: EMPTY_QUERY, stale: false, bytes: 0, consumers: 0, errorAt: 0 };
            this.entries.set(key, entry);
        }
        if (entry.snapshot.data !== undefined || this.now() - updatedAt > policy.maxAgeMs) return false;
        this.setData(key, entry, data, updatedAt);
        this.trim();
        return true;
    }
    private setData(key: string, entry: Entry, data: unknown, updatedAt: number) {
        const signature = JSON.stringify(data);
        entry.bytes = (signature?.length || 0) * 2;
        const value = entry.signature === signature ? entry.snapshot.data : data;
        entry.signature = signature;
        entry.stale = false;
        this.publish(key, entry, { data: value, updatedAt, error: null });
    }
    async read<T>(key: string, load: (signal: AbortSignal) => Promise<T>, policy: CachePolicy, signal?: AbortSignal, fresh = false): Promise<T> {
        signal?.throwIfAborted();
        let entry = this.entries.get(key);
        if (!entry) {
            entry = { snapshot: EMPTY_QUERY, stale: false, bytes: 0, consumers: 0, errorAt: 0 };
            this.entries.set(key, entry);
        }
        this.entries.delete(key);
        this.entries.set(key, entry);
        const age = this.now() - entry.snapshot.updatedAt;
        if (entry.snapshot.data !== undefined && age > policy.maxAgeMs) {
            entry.signature = undefined;
            this.publish(key, entry, { data: undefined });
        }
        const available = entry.snapshot.data !== undefined;
        const returnStale = available && !fresh && !entry.stale;
        if (!fresh && available && !entry.stale && age < policy.staleMs) {
            countPerformance("cache.memoryHit");
            return entry.snapshot.data as T;
        }
        if (!entry.promise && entry.snapshot.error && this.now() - entry.errorAt < 5_000) {
            if (available && !fresh) return entry.snapshot.data as T;
            throw entry.snapshot.error;
        }
        if (!entry.promise) {
            countPerformance(available ? "cache.staleHit" : "cache.miss");
            const controller = new AbortController();
            entry.controller = controller;
            const current = entry;
            const promise = Promise.resolve().then(() => load(controller.signal)).then((data) => {
                controller.signal.throwIfAborted();
                if (this.entries.get(key) === current) this.setData(key, current, data, this.now());
                return data;
            }).catch((error) => {
                if (!controller.signal.aborted && this.entries.get(key) === current) {
                    current.errorAt = this.now();
                    this.publish(key, current, { error });
                    countPerformance("cache.error");
                }
                throw error;
            }).finally(() => {
                if (current.promise !== promise) return;
                current.promise = undefined;
                this.publish(key, current, { fetching: false });
                this.trim();
            });
            entry.promise = promise;
            this.publish(key, entry, { fetching: true, error: null });
        } else countPerformance("cache.coalesced");
        const pending = this.consume<T>(key, entry, signal);
        this.trim();
        if (returnStale) {
            void pending.catch(() => {});
            return entry.snapshot.data as T;
        }
        return pending;
    }
    private consume<T>(key: string, entry: Entry, signal?: AbortSignal): Promise<T> {
        entry.consumers++;
        return new Promise<T>((resolve, reject) => {
            let released = false;
            const release = () => {
                if (released) return;
                released = true;
                entry.consumers--;
                signal?.removeEventListener("abort", abort);
            };
            const abort = () => {
                release();
                reject(signal?.reason);
                // Allow Strict Mode and another consumer to subscribe in this turn.
                void Promise.resolve().then(() => {
                    if (entry.consumers || !entry.promise) return;
                    entry.controller?.abort();
                    entry.promise = undefined;
                    this.publish(key, entry, { fetching: false });
                    countPerformance("cache.cancelled");
                });
            };
            signal?.addEventListener("abort", abort, { once: true });
            void entry.promise!.then((data) => { release(); if (!signal?.aborted) resolve(data as T); }, (error) => { release(); reject(error); });
        });
    }
    invalidate(matches: (key: string) => boolean = () => true, discard = false) {
        for (const [key, entry] of this.entries) {
            if (!matches(key)) continue;
            entry.controller?.abort();
            entry.promise = undefined;
            entry.stale = true;
            entry.errorAt = 0;
            this.publish(key, entry, {
                ...(discard ? { data: undefined, updatedAt: 0 } : {}),
                error: null, fetching: false, version: entry.snapshot.version + 1,
            });
            if (discard) { entry.signature = undefined; entry.bytes = 0; }
        }
    }
    private trim() {
        let bytes = [...this.entries.values()].reduce((total, entry) => total + entry.bytes, 0);
        for (const [key, entry] of this.entries) {
            if (this.entries.size <= this.maxEntries && bytes <= this.maxBytes) break;
            if (entry.consumers || this.listeners.get(key)?.size) continue;
            entry.controller?.abort();
            this.entries.delete(key);
            bytes -= entry.bytes;
            countPerformance("cache.evicted");
        }
    }
    diagnostics() { return { entries: this.entries.size, bytes: [...this.entries.values()].reduce((sum, entry) => sum + entry.bytes, 0) }; }
}
