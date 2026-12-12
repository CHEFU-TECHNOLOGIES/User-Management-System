import type { UserChange } from "@/lib/admin-api";
import { ActionLoadingSkeleton } from "../ui/action-loading-skeleton";

export function UserMutationPending({ change }: { change: UserChange }) {
    const label = change.role ? `Role change to ${change.role}` : change.disabled !== undefined
        ? change.disabled ? "Account suspension" : "Account activation" : "Session sign-out";
    return <div className="user-callout" role="status">
        <b>{label} requested.</b> Waiting for server confirmation. <ActionLoadingSkeleton label="Applying change" />
    </div>;
}
