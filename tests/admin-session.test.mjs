import assert from "node:assert/strict";
import { test } from "node:test";
import { getAdminSession, getServerAdminSession, setAdminSession, subscribeAdminSession } from "../lib/admin-session.ts";
import { loadTypeScript } from "./load-typescript.mjs";

test("verified identity survives new consumers while the server snapshot stays empty", () => {
    setAdminSession(null);
    const account = { uid: "admin", email: "admin@example.test", name: "Admin", photoURL: null, roles: ["admin"] };
    let notifications = 0;
    const unsubscribe = subscribeAdminSession(() => notifications++);
    setAdminSession(account);
    assert.equal(getAdminSession(), account);
    assert.equal(getServerAdminSession(), null);
    unsubscribe();
    const resubscribe = subscribeAdminSession(() => notifications++);
    assert.equal(getAdminSession(), account, "navigation reuses the verified account");
    setAdminSession(account);
    assert.equal(notifications, 1, "cached session resolution does not cause another update");
    setAdminSession(null);
    assert.equal(getAdminSession(), null, "logout or an access denial clears the identity");
    assert.equal(notifications, 2);
    resubscribe();
});

test("API session reuse and an access denial update the shared identity", async () => {
    const modules = new Map();
    let denied = false;
    let sessions = 0;
    const globals = {
        fetch: async (url) => {
            if (url.endsWith("/session")) {
                sessions++;
                return { ok: true, json: async () => ({ uid: "admin", email: "admin@example.test", roles: ["admin"] }) };
            }
            return denied
                ? { ok: false, status: 403, json: async () => ({ message: "Access removed" }) }
                : { ok: true, json: async () => ({ users: [] }) };
        },
    };
    const api = loadTypeScript(new URL("../lib/admin-api.ts", import.meta.url), globals, modules);
    const store = loadTypeScript(new URL("../lib/admin-session.ts", import.meta.url), globals, modules);
    await api.adminApi("/users");
    assert.equal(store.getAdminSession().uid, "admin");
    await api.adminApi("/users?search=alex");
    assert.equal(sessions, 1, "ordinary requests reuse the session result");
    denied = true;
    await assert.rejects(api.adminApi("/users?search=other"), /Access removed/);
    assert.equal(store.getAdminSession(), null, "403 clears the verified identity immediately");
});
