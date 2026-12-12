// Bound stalled response headers; preserve caller cancellation. Never retry writes.
export async function fetchWithDeadline(url: string, init: RequestInit, timeoutMs = 20_000) {
    const controller = new AbortController();
    const abort = () => controller.abort(init.signal?.reason);
    if (init.signal?.aborted) abort();
    else init.signal?.addEventListener("abort", abort, { once: true });
    const timer = setTimeout(() => controller.abort(new DOMException("The API request timed out.", "TimeoutError")), timeoutMs);
    try { return await fetch(url, { ...init, signal: controller.signal }); }
    finally { clearTimeout(timer); init.signal?.removeEventListener("abort", abort); }
}
