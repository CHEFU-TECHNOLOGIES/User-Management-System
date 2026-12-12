"use client";

import { Skeleton } from "../ui/skeleton";

export function RoleDistributionSkeleton() {
    return <article className="panel distribution-panel" role="status" aria-label="Loading role distribution">
        <div className="skeleton-stack"><Skeleton className="skeleton-heading" /><Skeleton className="skeleton-medium" /></div>
        <Skeleton className="skeleton-donut" />
        <div className="skeleton-stack"><Skeleton /><Skeleton className="skeleton-medium" /></div>
    </article>;
}
