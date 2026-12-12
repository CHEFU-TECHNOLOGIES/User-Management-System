type Sample = { count: number; totalMs: number; maxMs: number; bytes: number };
const samples = new Map<string, Sample>();
const counters: Record<string, number> = {};

// Bounded, in-process diagnostics. No identifiers, URLs, telemetry requests or logs.
export function countPerformance(name: string) {
    counters[name] = (counters[name] || 0) + 1;
}
export function measurePerformance(name: string, ms: number, bytes = 0) {
    if (!Number.isFinite(ms) || samples.size >= 40 && !samples.has(name)) return;
    const previous = samples.get(name) || { count: 0, totalMs: 0, maxMs: 0, bytes: 0 };
    samples.set(name, {
        count: previous.count + 1, totalMs: previous.totalMs + ms,
        maxMs: Math.max(previous.maxMs, ms), bytes: previous.bytes + bytes,
    });
}
export function getPerformanceDiagnostics() {
    return {
        counters: { ...counters },
        samples: Object.fromEntries([...samples].map(([name, value]) => [name, {
            ...value, averageMs: value.totalMs / value.count,
        }])),
    };
}
