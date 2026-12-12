"use client";

import { Skeleton } from "../ui/skeleton";

export function UserSearchSkeleton() {
    return <div className="user-search-progress" role="status" aria-label="Searching all accounts">
        <Skeleton />
    </div>;
}
