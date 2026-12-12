import { ReadCache } from "./read-cache";
import { AccountCache } from "./account-cache";
import { IndexedDbCache } from "./persistent-cache";
import { publishCacheEvent, subscribeCacheEvents } from "./cache-events";
import { setAdminSession } from "./admin-session";
import { getAdminSession } from "./admin-session";
import { EMPTY_QUERY, type QuerySnapshot } from "./query-cache";
import { measurePerformance, countPerformance } from "./performance-diagnostics";
import { fetchWithDeadline } from "./fetch-deadline";
import { adminApiBase as base, accountBase } from "./admin-endpoints";

export type AdminAccount = {
  uid: string;
  email: string;
  name: string;
  photoURL: string | null;
  roles: string[];
};
export type ManagedUser = {
  uid: string | null;
  email: string;
  name: string;
  roles: string[];
  apps: {
    id: string;
    name: string;
    enabled: boolean;
    firstSeenAt: string | null;
    lastSeenAt: string | null;
  }[];
  country: {
    code: string | null;
    name: string;
    source: "profile" | "detected";
  } | null;
  gender: string | null;
  status: "Active" | "Pending" | "Suspended" | "Unavailable" | "Deleted";
  verified: boolean;
  createdAt: string | null;
  lastLoginAt: string | null;
};
export type UserDetail = Omit<ManagedUser, "gender"> & {
  photoURL: string | null;
  phone: string | null;
  providers: string[];
  mfaEnrolled: boolean | null;
  authLastSignInAt: string | null;
  lastRefreshAt: string | null;
  sessionsValidAfter: string | null;
  updatedAt: string | null;
};
export type UserChange = { role?: string; disabled?: boolean; revokeSessions?: true; countryCode?: string; appId?: string; appEnabled?: boolean };
export type CountryOption = { code: string; name: string };
export type DirectoryUser = Omit<ManagedUser, "gender" | "lastLoginAt" | "apps"> & {
  apps: Pick<ManagedUser["apps"][number], "id" | "name" | "enabled">[];
};
export type UserPage = {
  users: DirectoryUser[];
  nextCursor: string | null;
  total: number | null;
};
export type Summary = {
  total: number;
  active: number;
  newUsers: number;
  admins: number;
  days: number;
  growth: { date: string; count: number }[];
  roles: { label: string; count: number }[];
  generatedAt: string;
};
export type AuditEvent = {
  id: string;
  actor: string;
  target: string;
  createdAt: string | null;
  outcome: string;
  change: UserChange;
};
export type AuditPage = { events: AuditEvent[]; nextCursor: string | null };

export { accountBase } from "./admin-endpoints";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
const reads = new ReadCache();
const dataCache = new AccountCache(new IndexedDbCache());
let sessionRevision = 0;
const mutations = new Map<string, { body: RequestInit["body"]; promise: Promise<unknown> }>();

function cachePath(path: string) {
  const url = new URL(path, "https://cache.local");
  if (url.searchParams.has("search"))
    url.searchParams.set(
      "search",
      url.searchParams.get("search")!.trim().toLowerCase(),
    );
  url.searchParams.sort();
  if (url.pathname === "/audit") return `audit:${encodeURIComponent(url.searchParams.get("target") || "*")}:${url.search}`;
  // Fetch the updated profile response once instead of reusing older pages.
  const version = url.pathname === "/users" ? "v6:" : url.pathname === "/users/detail" ? "v1:" : "";
  return `${version}${url.pathname}${url.search}`;
}

subscribeCacheEvents((event) => {
  if (event.kind === "session") {
    setAdminSession(null);
    sessionRevision++;
    reads.invalidate();
    dataCache.forget();
    if (typeof window !== "undefined")
      window.dispatchEvent(new Event("chefu-admin-session-cleared"));
  } else if (event.account === dataCache.identity)
    dataCache.dropMemory(event.path, event.prefixes);
});

export async function invalidateAdminReads(path?: string) {
  if (path) {
    const key = cachePath(path);
    await dataCache.invalidate(key);
    publishCacheEvent({ kind: "data", account: dataCache.identity, path: key });
  } else {
    await dataCache.invalidate();
    publishCacheEvent({ kind: "data", account: dataCache.identity });
  }
}

async function invalidateAdminData(path: string, owner: string | null) {
  if (path === '/apps' || path.startsWith('/apps/')) {
    const key = cachePath('/apps');
    await dataCache.invalidate(key, owner);
    publishCacheEvent({ kind: 'data', account: owner, path: key });
    return;
  }
  if (path.startsWith('/users/')) {
    const email = owner === dataCache.identity ? dataCache.userEmail(decodeURIComponent(path.slice('/users/'.length))) : undefined;
    const prefixes = ["v6:/users", email ? cachePath(`/users/detail?${new URLSearchParams({ email })}`) : "v1:/users/detail?", "/summary", "audit:*:"];
    prefixes.push(email ? `audit:${encodeURIComponent(email)}:` : "audit:");
    await dataCache.invalidateResources(prefixes, owner);
    publishCacheEvent({ kind: "data", account: owner, prefixes });
  } else {
    await dataCache.invalidate(undefined, owner);
    publishCacheEvent({ kind: "data", account: owner });
  }
}

export function getAdminQuery<T>(path: string | null): QuerySnapshot<T> {
  return path && getAdminSession() ? dataCache.snapshot<T>(cachePath(path)) : EMPTY_QUERY as QuerySnapshot<T>;
}
export function subscribeAdminQuery(path: string | null, listener: () => void) {
  return path ? dataCache.subscribe(cachePath(path), listener) : () => {};
}
export function retryAdminSession() { reads.invalidate(); sessionRevision++; }
export function adminCacheDiagnostics() { return dataCache.diagnostics(); }
export function getCachedUser(email: string) { return getAdminSession() ? dataCache.userPreview(email) : undefined; }

async function clearAccountCache(status = 401) {
  setAdminSession(null);
  const account = dataCache.identity;
  sessionRevision++;
  reads.invalidate();
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("chefu-admin-session-cleared", { detail: status }));
  await dataCache.clear();
  publishCacheEvent({ kind: "session", account });
}

async function session(signal?: AbortSignal) {
  return reads.read(
    "/session",
    async (requestSignal) => {
      const revision = sessionRevision;
      const account = await requestAdmin<AdminAccount>("/session", {
        signal: requestSignal,
      });
      requestSignal.throwIfAborted();
      if (revision !== sessionRevision)
        throw new DOMException("Session changed.", "AbortError");
      if (!account.uid || typeof account.uid !== "string")
        throw new Error("The server returned an invalid account identity.");
      dataCache.activate(account.uid);
      setAdminSession(account);
      return account;
    },
    signal,
  );
}

export async function adminApi<T>(
  path: string,
  init: RequestInit = {},
  options: { fresh?: boolean } = {},
): Promise<T> {
  const method = (init.method || "GET").toUpperCase();
  if (method === "GET" && path === "/session")
    return session(init.signal || undefined) as Promise<T>;
  await session(init.signal || undefined);
  if (method === "GET") {
    const key = cachePath(path);
    const background = path.startsWith('/summary') || (!options.fresh && dataCache.snapshot(key).data !== undefined);
    return dataCache.read(
      key,
      (signal) => requestAdmin<T>(path, { ...init, signal, priority: background ? 'low' : 'auto' }),
      init.signal || undefined, options.fresh,
    );
  }
  const owner = dataCache.identity;
  const mutationKey = JSON.stringify([owner, path]);
  const pending = mutations.get(mutationKey);
  if (pending) {
    if (pending.body === init.body) return pending.promise as Promise<T>;
    throw new Error("Another change to this resource is still in progress.");
  }
  const promise = requestAdmin<T>(path, init).finally(async () => {
    try { await invalidateAdminData(path, owner); }
    finally { mutations.delete(mutationKey); }
  });
  mutations.set(mutationKey, { body: init.body, promise });
  return promise;
}

async function requestAdmin<T>(path: string, init: RequestInit): Promise<T> {
  const started = performance.now();
  const resource = path.startsWith('/users/') && !path.startsWith('/users/detail') ? '/users/:uid'
    : path.startsWith('/apps/') ? '/apps/:id/action' : path.split('?')[0];
  countPerformance('api.requests');
  const endpoint = path === '/apps' || path.startsWith('/apps/') ? `/admin${path}` : `/admin/user-management${path}`;
  const response = await fetchWithDeadline(`${base}${endpoint}`, {
    ...init,
    credentials: "include",
    cache: "no-store",
    headers: {
      "x-chefu-app": "admin",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
  });
  if (!response.ok) {
    countPerformance('api.errors');
    measurePerformance(`api${resource}`, performance.now() - started);
    const data = await response.json().catch(() => ({}));
    if (response.status === 401 || response.status === 403)
      await clearAccountCache(response.status);
    const message = Array.isArray(data.message)
      ? data.message.join(" ")
      : data.message || data.error;
    throw new ApiError(
      response.status,
      message || `The server returned ${response.status}.`,
    );
  }
  const data = await response.json() as T;
  measurePerformance(`api${resource}`, performance.now() - started, Number(response.headers?.get('content-length')) || 0);
  return data;
}
export function accountUrl(path: "/login" | "/logout" | "/account") {
  const params = new URLSearchParams({
    app: "admin",
    returnTo: window.location.origin + "/",
  });
  return `${accountBase}${path}?${params}`;
}
export async function openAccount(path: "/login" | "/logout" | "/account") {
  // Complete persistent deletion before leaving this document.
  await clearAccountCache();
  window.location.assign(accountUrl(path));
}
export function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Unable to reach the CheFu API. Please try again.";
}
export function isAccessError(error: unknown): error is ApiError {
  return error instanceof ApiError && [401, 403].includes(error.status);
}
export { formatNumber, initials, formatDate } from "./format";
