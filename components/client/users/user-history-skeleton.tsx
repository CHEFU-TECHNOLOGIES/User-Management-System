"use client";

import "./user-history-skeleton.css";

export function UserHistorySkeleton() {
    return (
        <div role="status" aria-label="Loading history">
            <ol className="user-timeline user-history-skeleton" aria-hidden="true">
                {Array.from({ length: 3 }, (_, row) => (
                    <li key={row}>
                        <span className="history-marker" />
                        <div>
                            <div className="history-heading">
                                <span className="history-skeleton-line history-skeleton-title" />
                                <span className="history-skeleton-line history-skeleton-badge" />
                            </div>
                            <span className="history-skeleton-line history-skeleton-actor" />
                            <span className="history-skeleton-line history-skeleton-time" />
                        </div>
                    </li>
                ))}
            </ol>
        </div>
    );
}
