import { Skeleton } from "../ui/skeleton";

export function UserDetailSkeleton({ bodyOnly = false }: { bodyOnly?: boolean }) {
    return <div className="skeleton-stack" role="status" aria-label="Loading user profile and access details">
        {!bodyOnly && <section className="panel skeleton-profile" aria-hidden="true">
            <div className="skeleton-row"><Skeleton className="skeleton-avatar" /><div className="skeleton-stack"><Skeleton className="skeleton-heading" /><Skeleton className="skeleton-medium" /><Skeleton className="skeleton-short" /></div></div>
            <div className="skeleton-profile-fields">{Array.from({ length: 4 }, (_, field) => <div className="skeleton-stack" key={field}><Skeleton className="skeleton-short" /><Skeleton className="skeleton-medium" /></div>)}</div>
        </section>}
        <div className="skeleton-profile-grid" aria-hidden="true">
            <section className="panel skeleton-profile"><Skeleton className="skeleton-heading" /><div className="skeleton-profile-fields">{Array.from({ length: 8 }, (_, field) => <div className="skeleton-stack" key={field}><Skeleton className="skeleton-short" /><Skeleton /></div>)}</div></section>
            <section className="panel skeleton-profile skeleton-stack"><Skeleton className="skeleton-heading" />{Array.from({ length: 5 }, (_, field) => <Skeleton key={field} />)}</section>
        </div>
    </div>;
}
