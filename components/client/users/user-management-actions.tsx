"use client";

import { ActionLoadingSkeleton } from "../ui/action-loading-skeleton";

import { useState } from "react";
import { LogOut, Shield, ShieldAlert } from "lucide-react";
import { adminApi, errorMessage, type UserChange, type UserDetail } from "@/lib/admin-api";

const roles = ["admin", "moderator", "support", "user"];
const descriptions: Record<string, string> = {
  user: "Standard access to Chefu products.",
  support: "Identifies this account as a support team member.",
  moderator: "Identifies this account as a moderation team member.",
  admin: "Full access to this user management console.",
};

export function UserManagementActions({ user, currentUid, onUpdated, onAccessError }: {
  user: UserDetail;
  currentUid: string;
  onUpdated: () => Promise<void>;
  onAccessError: (error: unknown) => void;
}) {
  const initialRole = roles.find((role) => user.roles.some((value) => value.toLowerCase() === role)) || "user";
  const [role, setRole] = useState(initialRole);
  const [pending, setPending] = useState<{ title: string; description: string; change: UserChange } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const blocked = !user.uid || currentUid === user.uid;

  async function apply() {
    if (!pending || !user.uid || busy || blocked) return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      await adminApi(`/users/${encodeURIComponent(user.uid)}`, {
        method: "PATCH", body: JSON.stringify(pending.change),
      });
      setSuccess(`${pending.title} completed.`);
      setPending(null);
      await onUpdated();
    } catch (error) {
      onAccessError(error);
      setError(`${errorMessage(error)} A change may have partially applied. Refresh the account before retrying.`);
      setPending(null);
      await onUpdated();
    } finally {
      setBusy(false);
    }
  }

  return (
    <aside className="panel user-actions-panel" aria-busy={busy}>
      <div className="detail-section-title"><Shield size={18} /><h2>Account controls</h2></div>
      <p className="detail-muted">Manage access across the Chefu ecosystem.</p>
      {blocked && <div className="user-callout">{!user.uid
        ? "This profile has no matching authentication account. Access controls are unavailable."
        : "This is your account. Your administrator access is protected from changes here."}</div>}
      <fieldset disabled={blocked || busy || !!pending} className="user-controls">
        <label htmlFor="account-role">Account role</label>
        <select id="account-role" value={role} onChange={(event) => setRole(event.target.value)}>
          {roles.map((value) => <option key={value} value={value}>{value}</option>)}
        </select>
        <p className="detail-muted">{descriptions[role]} Other product roles are retained.</p>
        <button className="button button-primary" disabled={role === initialRole}
          onClick={() => setPending({ title: "Change role", description: `Change ${user.email} to ${role}. Existing sessions will be signed out.`, change: { role } })}>
          Review role change
        </button>
        <div className="detail-action-divider" />
        <h3><LogOut size={16} /> Session access</h3>
        <p className="detail-muted">Revoke existing sessions. The user can sign in again with their current credentials.</p>
        <button className="button button-secondary" onClick={() => setPending({ title: "Sign out all sessions", description: `Revoke existing sessions for ${user.email} across supported platforms.`, change: { revokeSessions: true } })}>
          Sign out all sessions
        </button>
        <div className="detail-action-divider" />
        <h3><ShieldAlert size={16} /> Account availability</h3>
        <p className="detail-muted">{user.status === "Suspended" ? "Restore sign-in access. Email verification remains unchanged." : "Block sign-in and revoke existing sessions. You can enable the account later."}</p>
        <button className={`button ${user.status === "Suspended" ? "button-secondary" : "button-danger"}`}
          onClick={() => setPending({ title: user.status === "Suspended" ? "Enable account" : "Suspend account", description: user.status === "Suspended" ? `Restore sign-in access for ${user.email}.` : `Block sign-in for ${user.email} and revoke their sessions.`, change: { disabled: user.status !== "Suspended" } })}>
          {user.status === "Suspended" ? "Enable account" : "Suspend account"}
        </button>
      </fieldset>
      {pending && <div className="user-confirmation" role="region" aria-label="Review account change">
        <h3>{pending.title}</h3>
        <p>{pending.description}</p>
        <p>This action is recorded in management history.</p>
        <div className="detail-button-row">
          <button className="button button-primary" disabled={busy} onClick={() => void apply()}>{busy ? <ActionLoadingSkeleton label="Applying account change" /> : "Confirm change"}</button>
          <button className="button button-secondary" disabled={busy} onClick={() => setPending(null)}>Cancel</button>
        </div>
      </div>}
      {success && <p className="user-success" role="status">{success}</p>}
      {error && <p className="inline-error" role="alert">{error}</p>}
    </aside>
  );
}
