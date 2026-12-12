import assert from "node:assert/strict";
import { test } from "node:test";
import { loadTypeScript } from "./load-typescript.mjs";

function harness() {
    const calls = [];
    let adminUid = "admin";
    let release;
    const gate = new Promise((resolve) => { release = resolve; });
    const globals = { fetch: async (url, init) => {
        const parsed = new URL(url);
        calls.push({ path: parsed.pathname, method: init.method || "GET", query: parsed.search });
        if (init.method === "PATCH") await gate;
        const email = parsed.searchParams.get("email");
        const data = parsed.pathname.endsWith("/session") ? { uid: adminUid, email: "admin@example.test", roles: ["admin"] }
            : email ? { uid: email.startsWith("target") ? "target" : "other", email }
            : parsed.pathname.endsWith("/users") ? { users: [], total: 0, nextCursor: null } : { ok: true };
        return { ok: true, json: async () => data };
    } };
    const modules = new Map();
    const api = loadTypeScript(new URL("../lib/admin-api.ts", import.meta.url), globals, modules);
    return { api, calls, release, switchAccount(uid) { adminUid = uid; api.retryAdminSession(); } };
}

test("pending mutations cannot be reused by a different administrator", async () => {
    const { api, calls, release, switchAccount } = harness();
    await api.adminApi("/session");
    const body = JSON.stringify({ role: "support" });
    const first = api.adminApi("/users/target", { method: "PATCH", body });
    while (!calls.some((call) => call.method === "PATCH")) await new Promise((resolve) => setTimeout(resolve, 0));
    switchAccount("admin-b");
    await api.adminApi("/session");
    const second = api.adminApi("/users/target", { method: "PATCH", body });
    while (calls.filter((call) => call.method === "PATCH").length < 2) await new Promise((resolve) => setTimeout(resolve, 0));
    release();
    await Promise.all([first, second]);
    assert.equal(calls.filter((call) => call.method === "PATCH").length, 2);
});

test("user mutation preserves unrelated detail/app caches and coalesces duplicate writes", async () => {
    const { api, calls, release } = harness();
    const a = "/users/detail?email=target%40example.test", b = "/users/detail?email=other%40example.test";
    await Promise.all([api.adminApi(a), api.adminApi(b), api.adminApi("/apps"), api.adminApi("/users")]);
    assert.equal(calls.filter((call) => call.path.endsWith("/session")).length, 1);
    const body = JSON.stringify({ role: "support" });
    const first = api.adminApi("/users/target", { method: "PATCH", body });
    const second = api.adminApi("/users/target", { method: "PATCH", body });
    await assert.rejects(api.adminApi("/users/target", { method: "PATCH", body: JSON.stringify({ disabled: true }) }), /still in progress/);
    release(); await Promise.all([first, second]);
    assert.equal(calls.filter((call) => call.method === "PATCH").length, 1);
    await Promise.all([api.adminApi(a), api.adminApi(b), api.adminApi("/apps"), api.adminApi("/users")]);
    assert.equal(calls.filter((call) => call.query.includes("target%40")).length, 2);
    assert.equal(calls.filter((call) => call.query.includes("other%40")).length, 1);
    assert.equal(calls.filter((call) => call.path.endsWith("/apps")).length, 1);
    assert.equal(calls.filter((call) => call.path.endsWith("/users")).length, 2);
    assert.equal(calls.filter((call) => call.path.endsWith("/session")).length, 1);
});

test("stalled requests have a deadline and caller cancellation is preserved", async () => {
    const { fetchWithDeadline } = loadTypeScript(new URL("../lib/fetch-deadline.ts", import.meta.url), {
        fetch: (_url, init) => new Promise((_resolve, reject) => {
            if (init.signal.aborted) reject(init.signal.reason);
            else init.signal.addEventListener("abort", () => reject(init.signal.reason), { once: true });
        }),
    });
    await assert.rejects(fetchWithDeadline("https://example.test", {}, 10), { name: "TimeoutError" });
    const controller = new AbortController();
    const request = fetchWithDeadline("https://example.test", { signal: controller.signal });
    controller.abort(); await assert.rejects(request, { name: "AbortError" });
});
