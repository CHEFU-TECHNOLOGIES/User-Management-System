"use client";

import { Skeleton } from "../ui/skeleton";
import { UsersTableSkeleton } from "./users-table-skeleton";

export function UserDirectorySkeleton() {
    return <section className="panel directory-card">
        <div className="directory-heading"><Skeleton className="skeleton-heading" /></div>
        <UsersTableSkeleton />
    </section>;
}
