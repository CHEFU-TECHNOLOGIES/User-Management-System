import { EmptyState } from "../ui/empty-state";
import { FileClock } from "lucide-react";
import { AuditLogSkeleton } from "@/components/presentation/dashboard/audit-log-skeleton";
import type { useAuditLog } from "@/components/client/dashboard/use-audit-log";

export function AuditLogView({ events, nextCursor, loading, error, feed, setPaging, revision }: ReturnType<typeof useAuditLog>) {
    return (
        <section className="panel audit-panel">
            <div className="panel-heading">
                <div>
                    <h2>Account management audit</h2>
                    <p>
                        Role and account-status changes made through this
                        console.
                    </p>
                </div>
            </div>
            {error && (
                <p role="alert" className="inline-error">
                    {error}{" "}
                    <button
                        onClick={feed.refetch}
                    >
                        Retry
                    </button>
                </p>
            )}
            <div className="table-scroll" role="region" tabIndex={0} aria-label="Account management audit table">
                <table className="users-table"><caption className="sr-only">Administrator account changes, newest first</caption>
                    <thead>
                        <tr>
                            <th scope="col">Time</th>
                            <th scope="col">Administrator</th>
                            <th scope="col">Account</th>
                            <th scope="col">Change</th>
                            <th scope="col">Result</th>
                        </tr>
                    </thead>
                    <tbody>
                        {events.map((event) => (
                            <tr key={event.id}>
                                <td>
                                    {event.createdAt
                                        ? new Date(
                                              event.createdAt,
                                          ).toLocaleString("en-ZA")
                                        : "Pending"}
                                </td>
                                <td>{event.actor}</td>
                                <td>{event.target}</td>
                                <td>
                                    {[
                                        event.change.revokeSessions && "Sign out all sessions",
                                        event.change.role &&
                                            `Role: ${event.change.role}`,
                                        event.change.disabled !== undefined &&
                                            (event.change.disabled
                                                ? "Suspend account"
                                                : "Enable account"),
                                    ]
                                        .filter(Boolean)
                                        .join("; ")}
                                </td>
                                <td>{event.outcome}</td>
                            </tr>
                        ))}
                        {loading && !events.length && <AuditLogSkeleton />}
                    </tbody>
                </table>
            </div>
            {!loading && !events.length && !error && (
                <EmptyState icon={FileClock} title="No changes recorded yet" description="Role changes, account availability and session revocations made here will appear in this audit trail." />
            )}
            {nextCursor && (
                <button
                    className="button button-secondary"
                    disabled={loading}
                    onClick={() => setPaging({ cursor: nextCursor, revision })}
                >
                    Load more
                </button>
            )}
        </section>
    );
}
