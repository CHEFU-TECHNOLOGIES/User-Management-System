import { Clock3 } from "lucide-react";
import { detailTime } from "@/lib/user-presentation";
import { UserHistorySkeleton } from "@/components/presentation/users/user-history-skeleton";
import type { useUserHistory } from "@/components/client/users/use-user-history";

export function UserHistoryView({ events, next, loading, error, feed, setCursor }: ReturnType<typeof useUserHistory>) {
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
            {loading && !events.length && <UserHistorySkeleton />}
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
                        onClick={feed.refetch}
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
