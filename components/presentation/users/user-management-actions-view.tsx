import { ConfirmationDialog } from "@/components/client/ui/confirmation-dialog";
import { ActionLoadingSkeleton } from "@/components/presentation/ui/action-loading-skeleton";
import { LogOut, Shield, ShieldAlert } from "lucide-react";
import {
    managedRoles as roles,
    roleDescriptions as descriptions,
} from "@/lib/user-management-options";
import type { useUserManagementActions } from "@/components/client/users/use-user-management-actions";

export function UserManagementActionsView({
    reviewRole,
    reviewSessions,
    reviewAvailability,
    user,
    initialRole,
    role,
    setRole,
    selectedAppId,
    setSelectedAppId,
    selectedApp,
    pending,
    setPending,
    busy,
    error,
    success,
    blocked,
    apply,
}: ReturnType<typeof useUserManagementActions>) {
    return (
        <aside
            id="account-controls"
            tabIndex={-1}
            className="panel user-actions-panel"
            aria-busy={busy}
        >
            <div className="detail-section-title">
                <Shield size={18} />
                <h2>Account controls</h2>
            </div>
            <p className="detail-muted">
                Manage access across the Chefu ecosystem.
            </p>
            {blocked && (
                <div className="user-callout">
                    {!user.uid
                        ? user.status === "Deleted"
                            ? "This account was deleted. Access controls are unavailable."
                            : "This profile has no matching authentication account. Access controls are unavailable."
                        : "This is your account. Your administrator access is protected from changes here."}
                </div>
            )}
            <fieldset disabled={blocked || busy} className="user-controls">
                <label htmlFor="account-role">Account role</label>
                <select
                    id="account-role"
                    value={role}
                    onChange={(event) => setRole(event.target.value)}
                >
                    {roles.map((value) => (
                        <option key={value} value={value}>
                            {value}
                        </option>
                    ))}
                </select>
                <p className="detail-muted">
                    {descriptions[role]} Other product roles are retained.
                </p>
                <button
                    className="button button-primary"
                    disabled={role === initialRole}
                    onClick={reviewRole}
                >
                    Review role change
                </button>
                <div className="detail-action-divider" />
                <h3>
                    <LogOut size={16} /> Session access
                </h3>
                <p className="detail-muted">
                    Revoke existing sessions. The user can sign in again with
                    their current credentials.
                </p>
                <button
                    className="button button-secondary"
                    onClick={reviewSessions}
                >
                    Sign out all sessions
                </button>
                <div className="detail-action-divider" />
                <h3>
                    <ShieldAlert size={16} /> Account availability
                </h3>
                <p className="detail-muted">
                    Choose an app to suspend or restore access. The shared account remains active.
                </p>
                <label htmlFor="account-app">Application</label>
                <select
                    id="account-app"
                    value={selectedAppId}
                    onChange={(event) => setSelectedAppId(event.target.value)}
                >
                    {user.apps.map((app) => (
                        <option key={app.id} value={app.id}>
                            {app.name} ({app.enabled ? "active" : "suspended"})
                        </option>
                    ))}
                </select>
                <button
                    className={`button ${selectedApp?.enabled ? "button-danger" : "button-secondary"}`}
                    disabled={!selectedApp}
                    onClick={reviewAvailability}
                >
                    {selectedApp
                        ? `${selectedApp.enabled ? "Suspend" : "Enable"} ${selectedApp.name} access`
                        : "No app available"}
                </button>
            </fieldset>
            {pending && (
                <ConfirmationDialog
                    title={pending.title}
                    description={pending.description}
                    danger={
                        pending.change.disabled === true ||
                        pending.change.revokeSessions === true
                    }
                    busy={busy}
                    onConfirm={apply}
                    onCancel={() => setPending(null)}
                />
            )}

            {success && (
                <p className="user-success" role="status">
                    {success}
                </p>
            )}
            {error && (
                <p className="inline-error" role="alert">
                    {error}
                </p>
            )}
        </aside>
    );
}
