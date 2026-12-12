// Run against a LOCAL production build. All API responses are synthetic fixtures.
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const modulePath = process.env.CHEFU_PUPPETEER || path.resolve(__dirname, "../../chefu-inc-backend/node_modules/puppeteer");
const puppeteer = require(modulePath);
const origin = process.argv[2] || "http://localhost:3101";
assert.ok(/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin), "Use a local test server.");
const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
    const browser = await puppeteer.launch({ headless: true, ...(fs.existsSync(edge) ? { executablePath: edge } : {}) });
    try {
        const page = await browser.newPage();
        await page.setViewport({ width: 1440, height: 1000 });
        const errors = [], calls = [], scripts = [];
        page.on("pageerror", (error) => errors.push(error.message));
        page.on("response", (response) => {
            if (response.request().resourceType() === "script") scripts.push(response.buffer().then((buffer) => buffer.length).catch(() => 0));
        });
        let name = "Alex Morgan", failMutation = false;
        const person = () => ({
            uid: "target", email: "alex@example.test", name, roles: ["user"], apps: [], country: null,
            status: "Active", verified: true, createdAt: "2026-01-01T12:00:00Z", lastLoginAt: null,
            photoURL: null, phone: null, providers: ["password"], mfaEnrolled: false,
            authLastSignInAt: null, lastRefreshAt: null, sessionsValidAfter: null, updatedAt: null,
        });
        await page.setRequestInterception(true);
        page.on("request", async (request) => {
            if (!request.url().startsWith("https://api.chefu.co.za/")) return request.continue();
            const url = new URL(request.url());
            const headers = {
                "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Credentials": "true",
                "Access-Control-Allow-Headers": "content-type,x-chefu-app", "Access-Control-Allow-Methods": "GET,PATCH,OPTIONS",
                "Content-Type": "application/json",
            };
            if (request.method() === "OPTIONS") return request.respond({ status: 204, headers });
            calls.push({ path: url.pathname, method: request.method(), query: url.search });
            // Deliberately slow enough that stale snapshots and pending feedback are observable.
            await delay(250);
            if (url.searchParams.get("search") === "blocked") return request.respond({ status: 403, headers, body: JSON.stringify({ message: "Access removed" }) }).catch(() => {});
            if (request.method() === "PATCH" && failMutation) return request.respond({ status: 500, headers, body: JSON.stringify({ message: "Mutation fixture failed" }) }).catch(() => {});
            let data;
            if (url.pathname.endsWith("/session")) data = { uid: "admin", email: "admin@example.test", name: "Administrator", roles: ["admin"], photoURL: null };
            else if (url.pathname.endsWith("/users/detail")) data = person();
            else if (url.pathname.endsWith("/summary")) data = { total: 10000, active: 1000, newUsers: 100, admins: 5, days: 30, growth: [], roles: [], generatedAt: new Date().toISOString() };
            else if (url.pathname.endsWith("/audit")) data = { events: [], nextCursor: null };
            else if (url.pathname.endsWith("/users")) {
                const cursor = Number(url.searchParams.get("cursor") || 0), search = url.searchParams.get("search") || "";
                const users = Array.from({ length: 25 }, (_, index) => cursor === 0 && index === 0 ? person()
                    : { ...person(), uid: `u${cursor + index}`, email: `person${String(cursor + index).padStart(5, "0")}@example.test`, name: `Person ${cursor + index}` });
                data = { users: search ? users.filter((user) => user.email.startsWith(search)) : users, total: search ? null : 10000, nextCursor: search ? null : String(cursor + 25) };
            } else data = { ok: true };
            return request.respond({ status: 200, headers, body: JSON.stringify(data) }).catch(() => {});
        });
        const count = (suffix) => calls.filter((call) => call.path.endsWith(suffix)).length;
        const nav = (text) => page.evaluate((text) => [...document.querySelectorAll(".side-nav button")].find((button) => button.textContent.trim() === text).click(), text);
        const button = (text) => page.evaluate((text) => [...document.querySelectorAll("button")].find((button) => button.textContent.trim() === text).click(), text);
        const firstName = () => page.$eval(".user-name-link", (node) => node.textContent);
        const start = performance.now();
        await page.goto(`${origin}/?section=Users`, { waitUntil: "domcontentloaded", timeout: 60000 });
        await page.waitForSelector(".user-name-link");
        const coldUsableMs = performance.now() - start;
        assert.equal(count("/users"), 1); assert.equal(count("/summary"), 0); assert.equal(count("/session"), 1);
        await page.evaluate(() => {
            window.sessionGates = 0; window.tableSkeletons = 0;
            new MutationObserver(() => {
                if (document.querySelector('[aria-label="Checking administrator session"]')) window.sessionGates++;
                if (document.querySelector('[aria-label="Loading accounts"]')) window.tableSkeletons++;
            }).observe(document.body, { childList: true, subtree: true });
        });
        await button("Next");
        await page.waitForFunction(() => document.querySelector(".user-name-link")?.textContent === "Person 25");
        assert.equal(count("/users"), 2);
        await page.evaluate(() => { window.tableSkeletons = 0; });
        const warmStart = performance.now();
        await button("Previous");
        await page.waitForFunction(() => document.querySelector(".user-name-link")?.textContent === "Alex Morgan");
        const cachedPageMs = performance.now() - warmStart;
        assert.equal(count("/users"), 2);
        assert.equal(await page.evaluate(() => window.tableSkeletons), 0);
        await nav("Analytics"); await page.waitForSelector(".growth-chart");
        // Advance the test clock; do not wait a minute or introduce polling.
        await page.evaluate(() => { const realNow = Date.now; Date.now = () => realNow() + 61000; });
        name = "Alex Updated";
        await page.evaluate(() => { window.tableSkeletons = 0; });
        await nav("Users"); await page.waitForSelector(".user-name-link");
        assert.equal(await firstName(), "Alex Morgan", "stale cache must render while the slow response is pending");
        await page.waitForFunction(() => document.querySelector(".user-name-link")?.textContent === "Alex Updated");
        assert.equal(count("/users"), 3, "one revalidation must serve prefetch and the directory");
        assert.equal(await page.evaluate(() => window.tableSkeletons), 0);
        await page.click(".user-name-link"); await page.waitForSelector(".user-hero");
        await page.waitForSelector(".user-actions-panel");
        assert.equal(count("/users/detail"), 1);
        failMutation = true;
        await button("Suspend account");
        await page.evaluate(() => { const node = [...document.querySelectorAll("button")].find((button) => button.textContent.trim() === "Confirm change"); node.click(); node.click(); });
        await page.waitForFunction(() => document.body.textContent.includes("Waiting for server confirmation"));
        assert.equal(await page.$eval(".user-hero-identity", (node) => node.textContent.includes("Active")), true);
        await page.waitForFunction(() => document.body.textContent.includes("Mutation fixture failed"));
        await page.waitForFunction(() => !document.body.textContent.includes("Waiting for server confirmation"));
        assert.equal(calls.filter((call) => call.method === "PATCH").length, 1);
        assert.equal(await page.$eval(".user-hero-identity", (node) => node.textContent.includes("Active")), true);
        await nav("Users"); await page.waitForSelector(".user-name-link");
        assert.equal(count("/session"), 1);
        assert.equal(await page.evaluate(() => window.sessionGates), 0);
        const storageSource = require("typescript").transpileModule(fs.readFileSync(path.resolve(__dirname, "../lib/persistent-cache.ts"), "utf8"), {
            compilerOptions: { module: require("typescript").ModuleKind.CommonJS, target: require("typescript").ScriptTarget.ES2022 },
        }).outputText;
        const diskEntries = await page.evaluate(async (source) => {
            const module = { exports: {} }; new Function("module", "exports", source)(module, module.exports);
            const cache = new module.exports.IndexedDbCache(), account = "__benchmark__";
            await cache.invalidate(account);
            const { version } = await cache.read(account, "probe");
            for (let index = 0; index < 160; index++) await cache.write(account, `page${index}`, { schema: 2, data: index, updatedAt: Date.now() }, version);
            const count = await new Promise((resolve) => {
                const open = indexedDB.open("chefu-admin-cache-v1", 2);
                open.onsuccess = () => {
                    const db = open.result, request = db.transaction("entries").objectStore("entries").index("byAge").count(IDBKeyRange.bound([account, 0], [account, Number.MAX_SAFE_INTEGER]));
                    request.onsuccess = () => { db.close(); resolve(request.result); };
                };
            });
            await cache.invalidate(account);
            await cache.write(account, "late", "must not return", version);
            if ((await cache.read(account, "late")).found) throw new Error("An invalidated disk version was restored");
            return count;
        }, storageSource);
        assert.equal(diskEntries, 128, "persistent cache must evict entries beyond its budget");
        await page.type('input[type="search"]', "blocked"); await page.keyboard.press("Enter");
        await page.waitForFunction(() => document.querySelector(".access-panel")?.textContent.includes("does not have administrator access"));
        assert.equal(await page.$(".user-name-link"), null, "access denial must remove private rows");
        const diagnostics = await page.evaluate(() => window.chefuPerformance());
        assert.equal(JSON.stringify(diagnostics).includes("example.test"), false);
        assert.equal(errors.length, 0, errors.join(" / "));
        console.log(JSON.stringify({ passed: true, fixture: { population: 10000, pageSize: 25, apiDelayMs: 250 }, coldUsableMs: +coldUsableMs.toFixed(1), cachedPageMs: +cachedPageMs.toFixed(1), diskEntries, scriptBytes: (await Promise.all(scripts)).reduce((sum, value) => sum + value, 0), requests: calls, diagnostics }, null, 2));
    } finally { await browser.close(); }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
