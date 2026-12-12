import { useEffect, useRef, useState } from "react";
import { adminApi, errorMessage, type UserChange, type UserDetail } from "@/lib/admin-api";
import { managedRoles as roles } from "@/lib/user-management-options";

export function useUserManagementActions({ user, currentUid, onUpdated, onAccessError, onPendingChange }: {
  user: UserDetail;
  currentUid: string;
  onUpdated: () => Promise<void>;
  onAccessError: (error: unknown) => void;
  onPendingChange: (change: UserChange | null) => void;
}) {
  const initialRole = roles.find((role) => user.roles.some((value) => value.toLowerCase() === role)) || "user";
  const [role, setRole] = useState(initialRole);
  const [pending, setPending] = useState<{ title: string; description: string; change: UserChange } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const locked = useRef(false);
  useEffect(() => { if (!busy) setRole(initialRole); }, [initialRole, busy]);
  const blocked = !user.uid || currentUid === user.uid;

  async function apply() {
    if (!pending || !user.uid || locked.current || blocked) return;
    locked.current = true;
    onPendingChange(pending.change);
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
      onPendingChange(null);
      locked.current = false;
      setBusy(false);
    }
  }

  const reviewRole = () => setPending({ title: "Change role", description: `Change ${user.email} to ${role}. Existing sessions will be signed out.`, change: { role } });
  const reviewSessions = () => setPending({ title: "Sign out all sessions", description: `Revoke existing sessions for ${user.email} across supported platforms.`, change: { revokeSessions: true } });
  const reviewAvailability = () => setPending({
    title: user.status === "Suspended" ? "Enable account" : "Suspend account",
    description: user.status === "Suspended" ? `Restore sign-in access for ${user.email}.` : `Block sign-in for ${user.email} and revoke their sessions.`,
    change: { disabled: user.status !== "Suspended" },
  });

  return { reviewRole, reviewSessions, reviewAvailability, user, initialRole, role, setRole, pending, setPending, busy, error, success, blocked, apply };
}
