"use client";

import { Skeleton } from "../ui/skeleton";

export function UserGrowthChartSkeleton() {
    return <article className="panel growth-panel" role="status" aria-label="Loading account growth">
        <div className="skeleton-stack"><Skeleton className="skeleton-heading" /><Skeleton className="skeleton-medium" /></div>
        <Skeleton className="skeleton-number" /><Skeleton className="skeleton-chart" />
    </article>;
}
