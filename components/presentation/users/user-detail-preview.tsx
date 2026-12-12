import { UserAvatar } from "./user-avatar";
import { type DirectoryUser } from "@/lib/admin-api";
import { initials } from "@/lib/format";
import { UserDetailSkeleton } from "./user-detail-skeleton";
import { UserStatusBadge } from "./user-status-badge";

export function UserDetailPreview({ user }: { user: DirectoryUser }) {
    return <>
        <section className="panel user-hero">
            <div className="user-hero-accent" />
            <div className="user-hero-content">
                <UserAvatar name={user.name} className="user-profile-avatar" />
                <div className="user-hero-identity">
                    <h1>{user.name}</h1><p>{user.email}</p>
                    <div className="detail-button-row">
                        <UserStatusBadge status={user.status} />
                        {user.roles.map((role) => <span key={role} className="detail-chip">{role}</span>)}
                    </div>
                </div>
            </div>
        </section>
        <UserDetailSkeleton bodyOnly />
    </>;
}
