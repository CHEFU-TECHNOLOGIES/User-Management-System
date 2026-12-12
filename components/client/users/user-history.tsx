"use client";

import { useEffect, useState } from "react";
import { Clock3 } from "lucide-react";
import {
    adminApi,
    errorMessage,
    invalidateAdminReads,
    type AuditPage,
    type AuditEvent,
} from "@/lib/admin-api";
import { detailTime } from "./user-profile";
import { UserHistorySkeleton } from "./user-history-skeleton";

export function UserHistory({
    email,
    revision,
    onAccessError,
}: {
    email: string;
    revision: number;
    onAccessError: (error: unknown) => void;
}) {
    const [events, setEvents] = useState<AuditEvent[]>([]);
    const [cursor, setCursor] = useState("");
    const [next, setNext] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [retry, setRetry] = useState(0);
    const path = `/audit?${new URLSearchParams({ target: email, cursor })}`;

    useEffect(() => {
        const controller = new AbortController();
        setLoading(true);
        setError("");
        void adminApi<AuditPage>(path, { signal: controller.signal })
            .then((data) => {
                if (controller.signal.aborted) return;
                setEvents((previous) =>
                    cursor
                        ? [
                              ...new Map(
                                  [...previous, ...data.events].map((event) => [
                                      event.id,
                                      event,
                                  ]),
                              ).values(),
                          ]
                        : data.events,
                );
                setNext(data.nextCursor);
            })
            .catch((error) => {
                if (controller.signal.aborted) return;
                onAccessError(error);
                setError(errorMessage(error));
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });
        return () => controller.abort();
    }, [path, cursor, revision, retry, onAccessError]);

    return (
        <section className="panel user-history-panel">
            <div className="detail-section-title">
                <Clock3 size={18} />
                <h2>Management history</h2>
            </div>
            <p className="detail-muted">
                Recorded changes to this account, newest first.
            </p>
            <ol className="user-timeline">
                {events.map((event) => (
                    <li key={event.id}>
                        <span
                            className={`history-marker history-${event.outcome}`}
                        />
                        <div>
                            <div className="history-heading">
                                <b>
                                    {[
                                        event.change.role &&
                                            `Role changed to ${event.change.role}`,
                                        event.change.disabled !== undefined &&
                                            (event.change.disabled
                                                ? "Account suspended"
                                                : "Account enabled"),
                                        event.change.revokeSessions &&
                                            "Sessions signed out",
                                    ]
                                        .filter(Boolean)
                                        .join(" · ") || "Account update"}
                                </b>
                                <span className="detail-chip">
                                    {event.outcome}
                                </span>
                            </div>
                            <p>{event.actor}</p>
                            <time>{detailTime(event.createdAt)}</time>
                        </div>
                    </li>
                ))}
            </ol>
            {loading && <UserHistorySkeleton />}
            {!loading && !events.length && !error && (
                <div className="detail-empty">
                    <Clock3 size={28} />
                    <h3>A clean slate</h3>
                    <p>
                        No management changes have been recorded for this user.
                    </p>
                </div>
            )}
            {error && (
                <div className="inline-error" role="alert">
                    {error}{" "}
                    <button
                        onClick={async () => {
                            await invalidateAdminReads(path);
                            setRetry((value) => value + 1);
                        }}
                    >
                        Retry history
                    </button>
                </div>
            )}
            {next && (
                <button
                    className="button button-secondary"
                    disabled={loading || !!error}
                    onClick={() => setCursor(next)}
                >
                    Load earlier changes
                </button>
            )}
        </section>
    );
}
