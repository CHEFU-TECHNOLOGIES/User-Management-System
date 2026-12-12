export type CachePolicy = { staleMs: number; maxAgeMs: number };
export function cachePolicy(path: string): CachePolicy {
    const resource = path.replace(/^v\d+:/, "").split("?")[0];
    if (resource === "/apps") return { staleMs: 300_000, maxAgeMs: 3_600_000 };
    if (resource === "/summary") return { staleMs: 60_000, maxAgeMs: 300_000 };
    return { staleMs: 60_000, maxAgeMs: 300_000 };
}
