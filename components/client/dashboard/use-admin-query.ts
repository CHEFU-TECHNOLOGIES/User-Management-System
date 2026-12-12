import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { adminApi, getAdminQuery, invalidateAdminReads, subscribeAdminQuery } from "@/lib/admin-api";
import { getAdminSession, getServerAdminSession, subscribeAdminSession } from "@/lib/admin-session";
import { EMPTY_QUERY, type QuerySnapshot } from "@/lib/query-cache";
import { measurePerformance } from "@/lib/performance-diagnostics";

export function useAdminQuery<T>(path: string | null, onAccessError: (error: unknown) => void, revision = 0) {
    const account = useSyncExternalStore(subscribeAdminSession, getAdminSession, getServerAdminSession);
    const subscribe = useCallback((listener: () => void) => subscribeAdminQuery(path, listener), [path, account?.uid]);
    const snapshot = useSyncExternalStore(subscribe, useCallback(() => getAdminQuery<T>(path), [path, account?.uid]), () => EMPTY_QUERY as QuerySnapshot<T>);
    const [requestError, setRequestError] = useState<{ path: string | null; error: unknown } | null>(null);
    useEffect(() => {
        if (!path || !account) return;
        const controller = new AbortController();
        setRequestError(null);
        void adminApi<T>(path, { signal: controller.signal }).catch((error) => {
            if (!controller.signal.aborted && (error as { name?: string })?.name !== "AbortError") setRequestError({ path, error });
        });
        return () => controller.abort();
    }, [path, account?.uid, revision, snapshot.version]);
    const error = snapshot.error || (requestError?.path === path ? requestError.error : null);
    useEffect(() => { if (error) onAccessError(error); }, [error, onAccessError]);
    useEffect(() => {
        if (snapshot.data === undefined) return;
        const mark = performance.getEntriesByName("chefu-route-start").at(-1) || performance.getEntriesByName("chefu-app-start").at(-1);
        if (!mark) return;
        measurePerformance("ui.firstUsableData", performance.now() - mark.startTime);
        performance.clearMarks(mark.name);
    }, [snapshot.data]);
    const refetch = useCallback(async () => {
        if (!path) return;
        setRequestError(null);
        try {
            await invalidateAdminReads(path);
            return await adminApi<T>(path, {}, { fresh: true });
        } catch (error) { setRequestError({ path, error }); }
    }, [path]);
    const readLatest = useCallback(() => path ? adminApi<T>(path) : Promise.resolve(undefined), [path]);
    return {
        data: snapshot.data, error, refetch, readLatest,
        loading: !!path && snapshot.data === undefined && !error,
        fetching: snapshot.fetching,
        updatedAt: snapshot.updatedAt,
    };
}
