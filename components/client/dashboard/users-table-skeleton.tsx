"use client";

import { Skeleton } from "../ui/skeleton";

export function UsersTableSkeleton() {
    return <div className="table-scroll" role="status" aria-label="Loading accounts">
        <table className="users-table skeleton-table" aria-hidden="true">
            <thead><tr>{["Name", "Roles", "Apps signed in to", "Country", "Status", "Verification", "Joined"].map((label) => <th key={label}>{label}</th>)}</tr></thead>
            <tbody>{Array.from({ length: 5 }, (_, row) => <tr key={row}>
                <td><div className="skeleton-row"><Skeleton className="skeleton-avatar" /><div className="skeleton-stack"><Skeleton /><Skeleton className="skeleton-medium" /></div></div></td>
                {Array.from({ length: 6 }, (_, column) => <td key={column}><Skeleton className="skeleton-medium" /></td>)}
            </tr>)}</tbody>
        </table>
    </div>;
}
