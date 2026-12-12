import { useState } from "react";
import { errorMessage } from "@/lib/admin-api";
import { useAuditFeed } from "../dashboard/use-audit-feed";

export function useUserHistory({
    email,
    revision,
    enabled = true,
    onAccessError,
}: {
    email: string;
    revision: number;
    enabled?: boolean;
    onAccessError: (error: unknown) => void;
}) {
    const [cursor, setCursor] = useState("");
    const path = `/audit?${new URLSearchParams({ target: email, cursor })}`;
    const feed = useAuditFeed(path, cursor, revision, onAccessError, enabled);
    const { events, nextCursor: next } = feed;
    const loading = feed.loading || feed.fetching;
    const error = feed.error ? errorMessage(feed.error) : "";


  return { events, next, loading, error, feed, setCursor };
}
