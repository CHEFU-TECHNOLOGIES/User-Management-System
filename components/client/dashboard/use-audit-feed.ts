import { useMemo, useRef } from "react";
import type { AuditEvent, AuditPage } from "@/lib/admin-api";
import { useAdminQuery } from "./use-admin-query";

export function useAuditFeed(path: string, cursor: string, revision: number, onAccessError: (error: unknown) => void, enabled = true) {
    const query = useAdminQuery<AuditPage>(enabled ? path : null, onAccessError, revision);
    const pages = useRef({ revision, values: new Map<string, AuditEvent[]>() });
    if (pages.current.revision !== revision) pages.current = { revision, values: new Map() };
    if (query.data) pages.current.values.set(cursor, query.data.events);
    const events = useMemo(() => {
        const values: AuditEvent[] = [];
        for (const [page, events] of pages.current.values) {
            values.push(...events);
            if (page === cursor) break;
        }
        return [...new Map(values.map((event) => [event.id, event])).values()];
    }, [cursor, revision, query.data]);
    return { ...query, events, nextCursor: query.data?.nextCursor || null };
}
