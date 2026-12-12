import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadTypeScript } from "../tests/load-typescript.mjs";

// Controlled latency experiment, not a production latency or billing claim.
const baselineRef = process.argv[2] || "8ae9e31ce711d6d12533e756eaee91681743daa4";
const root = fileURLToPath(new URL("../", import.meta.url));
const directory = await fs.mkdtemp(path.join(os.tmpdir(), "chefu-cache-baseline-"));
for (const name of ["account-cache", "read-cache"]) {
    const text = execFileSync("git", ["show", `${baselineRef}:lib/${name}.ts`], { cwd: root, encoding: "utf8" });
    await fs.writeFile(path.join(directory, `${name}.ts`), text);
}
const { AccountCache: Before } = loadTypeScript(pathToFileURL(path.join(directory, "account-cache.ts")));
const { AccountCache: After } = loadTypeScript(new URL("../lib/account-cache.ts", import.meta.url));
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function disk(writeMs) {
    const values = new Map(); let version = 0;
    return {
        async read(owner, key) { return { found: values.has(`${owner}:${key}`), value: values.get(`${owner}:${key}`), version: String(version) }; },
        async write(owner, key, value, expected) { await delay(writeMs); if (expected === String(version)) values.set(`${owner}:${key}`, value); },
        async invalidate(owner, key) {
            version++;
            for (const name of values.keys()) if (!owner || name.startsWith(`${owner}:`) && (!key || name === `${owner}:${key}`)) values.delete(name);
        },
        async invalidateMatching(owner, prefixes) {
            version++;
            for (const name of values.keys()) if (prefixes.some((prefix) => name.startsWith(`${owner}:${prefix}`))) values.delete(name);
        },
    };
}
async function run(Type, optimized) {
    let clock = Date.now(), loads = 0;
    const cache = new Type(disk(40), () => clock); cache.activate("verified-admin");
    const load = async () => { loads++; await delay(80); return { version: loads, users: Array.from({ length: 25 }, (_, uid) => ({ uid })) }; };
    let start = performance.now(); await cache.read("/users?cursor=", load);
    const coldMs = performance.now() - start;
    start = performance.now(); await cache.read("/users?cursor=", load);
    const warmMs = performance.now() - start;
    await delay(50); clock += 61_000;
    start = performance.now(); const stale = await cache.read("/users?cursor=", load);
    const staleDisplayMs = performance.now() - start;
    await delay(140);
    const currentVersion = optimized ? cache.snapshot("/users?cursor=").data.version : stale.version;
    const resources = ["/apps", "/users/detail?a", "/users/detail?b", "/summary?days=30"];
    let resourceLoads = 0;
    const value = async () => ++resourceLoads;
    for (const key of resources) await cache.read(key, value);
    await delay(50);
    if (optimized) await cache.invalidateResources(["/users/detail?a", "/summary"]);
    else await cache.invalidate();
    resourceLoads = 0;
    for (const key of resources) await cache.read(key, value);
    return { coldMs: +coldMs.toFixed(2), warmMs: +warmMs.toFixed(2), staleDisplayMs: +staleDisplayMs.toFixed(2), reconciledVersion: currentVersion, networkLoadsForInitialAndStale: loads, reloadsAfterUserMutation: resourceLoads };
}
const results = { baselineRef, fixture: { apiMs: 80, persistenceMs: 40, pageSize: 25 }, before: await run(Before, false), after: await run(After, true) };
console.log(JSON.stringify(results, null, 2));
// The path is a freshly created, explicitly scoped temporary directory.
if (path.resolve(directory).startsWith(path.resolve(os.tmpdir()) + path.sep)) await fs.rm(directory, { recursive: true, force: true });
