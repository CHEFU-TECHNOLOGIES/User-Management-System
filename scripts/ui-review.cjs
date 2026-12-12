// Local UI review only. Every API request is intercepted with synthetic fixtures.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const puppeteer = require(process.env.CHEFU_PUPPETEER || path.resolve(__dirname, "../../chefu-inc-backend/node_modules/puppeteer"));
const checkContrast = require("./ui-contrast.cjs");
const origin = process.argv[2] || "http://localhost:3101";
assert.match(origin, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/);
const output = path.resolve(process.env.TEMP || ".", "chefu-ui-review");
fs.mkdirSync(output, { recursive: true });

async function main() {
    const browser = await puppeteer.launch({ headless: true, executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" });
    const page = await browser.newPage(), errors = [], calls = [], screenshots = [];
    let contrastSamples = 0;
    page.on("pageerror", (error) => errors.push(error.message));
    const user = { uid: "target", email: "alex@example.test", name: "Alex Morgan", roles: ["user", "seller"], apps: [{ id: "cloudence", name: "Cloudence", enabled: true }], country: { name: "South Africa", code: "ZA", source: "profile" }, status: "Active", verified: true, createdAt: "2026-01-01T12:00:00Z", lastLoginAt: "2026-12-10T10:00:00Z", photoURL: null, phone: "+27 71 123 4567", providers: ["password", "google.com"], mfaEnrolled: true, authLastSignInAt: "2026-12-10T10:00:00Z", lastRefreshAt: null, sessionsValidAfter: null, updatedAt: null };
    const people = Array.from({ length: 8 }, (_, i) => ({ ...user, uid: `user${i}`, email: `${["alex", "olivia", "daniel", "maya", "james", "amina", "lucas", "ella"][i]}@example.test`, name: ["Alex Morgan", "Olivia Chen", "Daniel Wilson", "Maya Patel", "James Thompson", "Amina Hassan", "Lucas Silva", "Ella Anderson"][i], roles: i === 1 ? ["admin"] : i === 3 ? ["support"] : ["user"], status: i === 2 ? "Suspended" : i === 4 ? "Pending" : i === 6 ? "Unavailable" : "Active", verified: i !== 4 }));
    const app = { client_id: "client-example", app_id: "cloudence", name: "Cloudence", owner: "admin@example.test", client_type: "confidential", status: "approved", origins: ["https://cloudence.example.test"], redirect_uris: ["https://cloudence.example.test/auth/callback"], allowed_scopes: ["openid", "profile", "email"], created_at: "2026-01-01T12:00:00Z", registry_version: 1 };
    let empty = false, deny = false, failRegistration = false;
    await page.setRequestInterception(true);
    page.on("request", async (request) => {
        if (!request.url().startsWith("https://api.chefu.co.za/")) return request.continue();
        const url = new URL(request.url());
        const headers = { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "content-type,x-chefu-app", "Access-Control-Allow-Methods": "GET,PATCH,POST,OPTIONS", "Content-Type": "application/json" };
        if (request.method() === "OPTIONS") return request.respond({ status: 204, headers });
        calls.push({ path: url.pathname, method: request.method() });
        if (deny) return request.respond({ status: 403, headers, body: JSON.stringify({ message: "Access removed" }) });
        if (failRegistration && url.pathname.endsWith("/apps/register"))
            return request.respond({ status: 500, headers, body: JSON.stringify({ message: "Registration fixture failed" }) });
        let data;
        if (url.pathname.endsWith("/session")) data = { uid: "admin", email: "admin@example.test", name: "Jordan Ellis", photoURL: null, roles: ["admin"] };
        else if (url.pathname.endsWith("/summary")) data = { total: 1284, active: 956, newUsers: 148, admins: 12, days: 30, growth: Array.from({ length: 15 }, (_, i) => ({ date: `2026-12-${String(i + 1).padStart(2, "0")}T00:00:00Z`, count: [3, 8, 6, 12, 9, 14, 11, 18, 16, 12, 20, 23, 16, 27, 31][i] })), roles: [{ label: "Administrators", count: 12 }, { label: "Other accounts", count: 1272 }], generatedAt: "2026-12-12T10:00:00Z" };
        else if (url.pathname.endsWith("/users/detail")) data = user;
        else if (url.pathname.endsWith("/users")) data = { users: empty ? [] : people, total: empty ? 0 : 1284, nextCursor: null };
        else if (url.pathname.endsWith("/audit")) data = { events: empty ? [] : [{ id: "event1", actor: "admin@example.test", target: "alex@example.test", createdAt: "2026-12-12T09:12:00Z", outcome: "completed", change: { role: "support" } }], nextCursor: null };
        else if (url.pathname.endsWith("/apps")) data = { staticApps: [{ id: "chefu-account", name: "Chefu Account", origins: ["https://myaccount.chefu.co.za"] }], dynamicApps: { records: empty ? [] : [app], limit: 25 } };
        else if (request.method() === "PATCH") {
            const change = JSON.parse(request.postData());
            if (change.role) user.roles = [change.role];
            if (change.disabled !== undefined) user.status = change.disabled ? "Suspended" : "Active";
            data = { ok: true };
        } else data = { ok: true };
        await request.respond({ status: 200, headers, body: JSON.stringify(data) });
    });
    const click = (text) => page.evaluate((text) => { const node = [...document.querySelectorAll("button")].find((node) => node.textContent.trim() === text); if (!node) throw new Error(`Button missing: ${text}`); node.focus(); node.click(); }, text);
    const nav = async (name) => {
        await page.waitForSelector(`.side-nav button[aria-label="${name}"]`);
        if ((await page.viewport()).width <= 850) {
            await page.click('[aria-label="Toggle navigation"]');
            await page.waitForSelector('.sidebar-open');
        }
        await page.evaluate((name) => document.querySelector(`.side-nav button[aria-label="${name}"]`).click(), name);
        await page.waitForFunction((name) => document.querySelector(".breadcrumbs b")?.textContent === name, {}, name);
    };
    async function shot(name) {
        await page.evaluate(() => { window.scrollTo(0, 0); return document.fonts.ready; });
        await new Promise((resolve) => setTimeout(resolve, 200));
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, `Page overflow: ${name}`);
        assert.equal(await page.evaluate(() => [...document.querySelectorAll("button")].filter((node) => node.getClientRects().length && !node.closest('[inert]') && !node.textContent.trim() && !node.getAttribute("aria-label")).length), 0, `Unlabelled button: ${name}`);
        const contrast = await checkContrast(page);
        contrastSamples += contrast.checked;
        assert.deepEqual(contrast.failures, [], `Contrast: ${name}: ${JSON.stringify(contrast.failures)}`);
        const file = path.join(output, `${name}.png`); await page.screenshot({ path: file, fullPage: true }); screenshots.push(file);
    }
    try {
        await page.setViewport({ width: 1440, height: 1000 });
        await page.goto(origin, { waitUntil: "networkidle0" }); await page.waitForSelector('.user-name-link');
        await shot("desktop-overview");
        await nav("Users"); await shot("desktop-users");
        await page.click('[aria-label="Toggle navigation"]'); assert.ok(await page.$('.sidebar-collapsed')); await shot("desktop-collapsed"); await page.click('[aria-label="Toggle navigation"]');
        await nav("Roles & permissions"); await shot("desktop-roles");
        await nav("Analytics"); await page.waitForSelector('.growth-chart'); await shot("desktop-analytics");
        await nav("Apps"); await page.waitForSelector('.registered-app-card'); await shot("desktop-apps");
        await click("Register app"); await shot("desktop-registration");
        await page.type('input[name="name"]', "An example application"); await page.type('input[name="appId"]', "example-app");
        await page.$eval('form', (node) => { window.formValid = node.checkValidity(); }); assert.equal(await page.evaluate(() => window.formValid), false, "Missing callbacks/origins must fail native validation");
        await page.type('textarea[name="origins"]', 'https://example.test');
        await page.type('textarea[name="callbacks"]', 'https://example.test/auth/callback');
        failRegistration = true; await click("Register application");
        await page.waitForFunction(() => document.body.textContent.includes("Registration fixture failed"));
        assert.equal(await page.$eval('input[name="name"]', (node) => node.value), "An example application", "Failed registration must retain input");
        const postsBeforeCancel = calls.filter((call) => call.method === "POST").length;
        await click("Cancel"); await click("Revoke"); await page.waitForSelector('dialog[open]');
        assert.equal(await page.$eval('dialog', (node) => node.contains(document.activeElement)), true); await shot("desktop-app-confirmation");
        await page.keyboard.press("Escape"); assert.equal(await page.$('dialog[open]'), null);
        assert.equal(calls.filter((call) => call.method === "POST").length, postsBeforeCancel, "Cancelling app confirmation must not mutate");
        await nav("Audit logs"); await page.waitForFunction(() => document.body.textContent.includes("Role: support")); await shot("desktop-audit");
        await nav("Settings"); await shot("desktop-settings");
        await nav("Users"); await page.click('.user-name-link'); await page.waitForSelector('.user-actions-panel'); await shot("desktop-profile");
        await page.click('#user-tab-overview'); await page.keyboard.press("ArrowRight"); await page.waitForSelector('.user-security-panel');
        assert.equal(await page.$eval('#user-tab-security', (node) => node === document.activeElement), true); await shot("desktop-security");
        await click("Suspend account"); await page.waitForSelector('dialog[open]'); await shot("desktop-user-confirmation"); await page.keyboard.press("Escape");
        await page.waitForFunction(() => document.activeElement?.textContent.trim() === "Suspend account");
        const completeChange = async (button, expected) => {
            await click(button); await page.waitForSelector('dialog[open]'); await click("Confirm change");
            await page.waitForFunction((expected) => document.querySelector('.user-hero-identity')?.textContent.includes(expected), {}, expected);
            await page.waitForFunction(() => document.querySelector('.user-actions-panel')?.getAttribute('aria-busy') === 'false');
        };
        await page.select('#account-role', 'support'); await completeChange("Review role change", "support");
        await completeChange("Suspend account", "Suspended"); await completeChange("Enable account", "Active");
        await click("Sign out all sessions"); await click("Confirm change");
        await page.waitForFunction(() => document.body.textContent.includes("Sign out all sessions completed."));
        await page.waitForFunction(() => document.querySelector('.user-actions-panel')?.getAttribute('aria-busy') === 'false');
        await page.setViewport({ width: 768, height: 1000 }); await shot("tablet-profile");
        await nav("Users"); await page.waitForSelector('.user-name-link'); await shot("tablet-users");
        await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true }); await page.waitForSelector(".user-name-link"); await shot("mobile-users");
        await page.click('[aria-label="Toggle navigation"]'); await page.waitForSelector('.sidebar-open');
        assert.equal(await page.$eval('#workspace-navigation', (node) => node.contains(document.activeElement)), true);
        await shot("mobile-navigation"); await page.keyboard.press("Escape");
        assert.equal(await page.$('.sidebar-open'), null); assert.equal(await page.$eval('[aria-label="Toggle navigation"]', (node) => node === document.activeElement), true);
        await page.click('.user-name-link'); await page.waitForSelector('.user-actions-panel'); await shot("mobile-profile");
        await click("Suspend account"); await page.waitForSelector('dialog[open]'); await shot("mobile-confirmation"); await page.keyboard.press("Escape");
        await page.setViewport({ width: 320, height: 720, isMobile: true, hasTouch: true }); await shot("small-phone-profile");
        await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
        await nav("Overview"); await page.waitForSelector('.growth-chart'); await shot("mobile-overview");
        await nav("Apps"); await page.waitForSelector('.registered-app-card'); await click("Register app"); await shot("mobile-registration");
        await nav("Settings"); await page.click('[role="switch"]'); await shot("mobile-dark-settings");
        await page.setViewport({ width: 1440, height: 1000, isMobile: false, hasTouch: false }); await nav("Users"); await shot("desktop-dark-users");
        empty = true; await page.reload({ waitUntil: "networkidle0" }); await nav("Users");
        // Explicit refresh invalidates the persisted fixture before checking empty UI.
        await click("Refresh"); await page.waitForFunction(() => document.body.textContent.includes("No accounts match")); await shot("desktop-empty");
        deny = true; await click("Refresh"); await page.waitForSelector('.access-panel'); await shot("access-denied");
        assert.equal(errors.length, 0, errors.join(" / "));
        console.log(JSON.stringify({ passed: true, screenshots, contrastSamples, requests: calls.length, checks: ["desktop/tablet/mobile overflow", "button names", "representative text contrast", "native validation", "dialog focus and Escape", "cancelled mutations", "role, suspension, reactivation and session mutations", "tab keyboard navigation", "mobile focus trap and restoration", "dark theme", "empty and denied states"] }, null, 2));
    } finally { await browser.close(); }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
