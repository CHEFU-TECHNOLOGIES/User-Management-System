"use client";

import { Skeleton } from "./skeleton";

export function ActionLoadingSkeleton({ label }: { label: string }) {
    return <span className="action-loading-skeleton" role="status">
        <span className="sr-only">{label}</span>
        <Skeleton />
    </span>;
}
