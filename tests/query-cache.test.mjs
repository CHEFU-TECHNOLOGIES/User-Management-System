import assert from "node:assert/strict";
import { test } from "node:test";
import { loadTypeScript } from "./load-typescript.mjs";

const { QueryCache } = loadTypeScript(new URL("../lib/query-cache.ts", import.meta.url));
const policy = { staleMs: 60, maxAgeMs: 300 };
const deferred = () => {
    let resolve, reject;
    const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
    return { promise, resolve, reject };
};

test("100 simultaneous consumers share one load and obtain a synchronous snapshot", async () => {
    const cache = new QueryCache();
    let loads = 0;
    const data = await Promise.all(Array.from({ length: 100 }, () => cache.read("page", async () => ++loads, policy)));
    assert.equal(loads, 1);
    assert.ok(data.every((value) => value === 1));
    assert.equal(cache.snapshot("page").data, 1);
});

test("stale data displays immediately, coalesces revalidation, and updates observers", async () => {
    let now = 1000, notifications = 0, loads = 0;
    const cache = new QueryCache(() => now);
    await cache.read("page", async () => "cached", policy);
    now += 61;
    const pending = deferred();
    const unsubscribe = cache.subscribe("page", () => notifications++);
    const read = () => cache.read("page", async () => { loads++; return pending.promise; }, policy);
    assert.equal(await read(), "cached");
    assert.equal(await read(), "cached");
    assert.equal(cache.snapshot("page").fetching, true);
    assert.equal(loads, 1);
    pending.resolve("new");
    await cache.read("page", async () => "unexpected", policy, undefined, true);
    assert.equal(cache.snapshot("page").data, "new");
    assert.ok(notifications >= 2);
    unsubscribe();
});

test("expired snapshots require fresh data; a failed refresh retains only valid stale content", async () => {
    let now = 1000;
    const cache = new QueryCache(() => now);
    await cache.read("page", async () => "old", policy);
    now += 61;
    assert.equal(await cache.read("page", async () => { throw new Error("offline"); }, policy), "old");
    await assert.rejects(cache.read("page", async () => "unexpected", policy, undefined, true), /offline/);
    assert.equal(cache.snapshot("page").data, "old");
    now += 6000;
    assert.equal(await cache.read("page", async () => "fresh", policy), "fresh");
    assert.equal(cache.snapshot("page").data, "fresh");
});

test("cancellation waits for the final consumer, and the cancelled key can be retried", async () => {
    const cache = new QueryCache();
    const first = new AbortController(), second = new AbortController();
    const pending = deferred();
    let networkSignal;
    const load = (signal) => { networkSignal = signal; return pending.promise; };
    const a = cache.read("search", load, policy, first.signal);
    const b = cache.read("search", load, policy, second.signal);
    await Promise.resolve();
    first.abort(); await assert.rejects(a, { name: "AbortError" });
    assert.equal(networkSignal.aborted, false);
    second.abort(); await assert.rejects(b, { name: "AbortError" });
    await Promise.resolve();
    assert.equal(networkSignal.aborted, true);
    assert.equal(await cache.read("search", async () => "new", policy), "new");
    pending.resolve("late"); await Promise.resolve();
    assert.equal(cache.snapshot("search").data, "new");
});

test("an invalidated late response cannot overwrite a reconciled mutation", async () => {
    const cache = new QueryCache();
    const pending = deferred();
    const old = cache.read("user", () => pending.promise, policy);
    await Promise.resolve();
    cache.invalidate((key) => key === "user");
    assert.equal(await cache.read("user", async () => "confirmed", policy), "confirmed");
    pending.resolve("old"); await assert.rejects(old, { name: "AbortError" });
    assert.equal(cache.snapshot("user").data, "confirmed");
});

test("thousands of visited page keys stay within the memory entry and byte limits", async () => {
    const cache = new QueryCache(Date.now, 32, 32_768);
    for (let page = 0; page < 2000; page++) await cache.read(String(page), async () => "x".repeat(1000), policy);
    assert.ok(cache.diagnostics().entries <= 32);
    assert.ok(cache.diagnostics().bytes <= 32_768);
});
