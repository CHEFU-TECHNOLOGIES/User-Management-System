"use client";

import { Skeleton } from "../ui/skeleton";

export function DashboardMetricsSkeleton() {
    return <section className="metrics-grid" role="status" aria-label="Loading user statistics">
        {Array.from({ length: 4 }, (_, card) => <article className="metric-card" key={card} aria-hidden="true">
            <Skeleton className="skeleton-medium" /><Skeleton className="skeleton-number" /><Skeleton />
        </article>)}
    </section>;
}
