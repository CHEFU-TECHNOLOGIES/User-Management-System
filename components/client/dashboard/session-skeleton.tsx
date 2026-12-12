"use client";

import { Skeleton } from "../ui/skeleton";

export function SessionSkeleton() {
    return <div className="skeleton-stack skeleton-session" role="status" aria-label="Checking administrator session">
        <Skeleton className="skeleton-heading" />
        <Skeleton />
        <Skeleton className="skeleton-medium" />
    </div>;
}
