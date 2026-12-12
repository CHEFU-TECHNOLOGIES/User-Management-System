import { useState } from "react";
import { errorMessage } from "@/lib/admin-api";
import { useAuditFeed } from "./use-audit-feed";

export function useAuditLog({
    revision,
    enabled = true,
    onAccessError,
}: {
    revision: number;
    enabled?: boolean;
    onAccessError: (error: unknown) => void;
}) {
    const [paging, setPaging] = useState({ cursor: "", revision });
    const cursor = paging.revision === revision ? paging.cursor : "";
    const readPath = `/audit?${new URLSearchParams({ cursor })}`;
    const feed = useAuditFeed(readPath, cursor, revision, onAccessError, enabled);
    const { events, nextCursor } = feed;
    const loading = feed.loading || feed.fetching;
    const error = feed.error ? errorMessage(feed.error) : "";
  return { events, nextCursor, loading, error, feed, setPaging, revision };
}
