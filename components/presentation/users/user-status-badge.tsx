import type { ManagedUser } from "@/lib/admin-api";

const descriptions: Record<ManagedUser["status"], string> = {
    Active: "Account can sign in and email is verified.",
    Pending: "Account exists, but email is not verified yet.",
    Suspended: "Administrator has disabled sign-in.",
    Unavailable: "The profile exists in database, but no matching Auth account was found.",
    Deleted: "The account was deleted; its deletion status and timestamp remain in the profile.",
};

export function UserStatusBadge({ status }: { status: ManagedUser["status"] }) {
    const description = descriptions[status];
    return <span
        className={`status-pill status-${status.toLowerCase()}`}
        title={description}
        aria-label={`${status}: ${description}`}
    >
        <i aria-hidden="true" />{status}
    </span>;
}
