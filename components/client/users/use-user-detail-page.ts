import { hideFailedImage } from "@/lib/browser-ui";
import { useState, type KeyboardEvent } from "react";
import { adminApi, errorMessage, getCachedUser, invalidateAdminReads, type AdminAccount, type UserDetail, type UserChange } from "@/lib/admin-api";
import { useAdminQuery } from "../dashboard/use-admin-query";
import { downloadCsv } from "@/lib/csv";

export function useUserDetailPage({
    email,
    account,
    onAccessError,
    notify,
}: {
    email: string;
    account: AdminAccount;
    onAccessError: (error: unknown) => void;
    notify: (message: string) => void;
}) {
    const [tab, setTab] = useState("overview");
    const [pendingChange, setPendingChange] = useState<UserChange | null>(null);
    const [revision, setRevision] = useState(0);
    const [sendingVerification, setSendingVerification] = useState(false);
    const path = `/users/detail?${new URLSearchParams({ email })}`;
    const query = useAdminQuery<UserDetail>(path, onAccessError);
    const user = query.data;
    const preview = !user ? getCachedUser(email) : undefined;
    const loading = query.loading;
    const refreshing = query.fetching && !!user;
    const error = query.error ? errorMessage(query.error) : "";
    function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, value: string) {
        const tabs = ["overview", "security", "apps", "history"];
        let index = tabs.indexOf(value);
        if (event.key === "ArrowRight") index = (index + 1) % tabs.length;
        else if (event.key === "ArrowLeft") index = (index + tabs.length - 1) % tabs.length;
        else if (event.key === "Home") index = 0;
        else if (event.key === "End") index = tabs.length - 1;
        else return;
        event.preventDefault(); setTab(tabs[index]);
        (event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[index])?.focus();
    }
    async function refresh() {
        try {
            await query.refetch();
            if (tab === "history") await invalidateAdminReads(`/audit?${new URLSearchParams({ target: email, cursor: "" })}`);
            setRevision((value) => value + 1);
        }
        catch { /* Query state displays the authoritative error. */ }
    }
    async function afterUpdate() {
        // Invalidation retains the confirmed snapshot while reconciling the change.
        try { await query.readLatest(); }
        catch { /* A partial failure stays visible; never auto-repeat a mutation. */ }
        setRevision((value) => value + 1);
    }

    async function sendVerificationEmail() {
        if (!user?.uid || sendingVerification) return;
        setSendingVerification(true);
        try {
            const result = await adminApi<{ sent: boolean; verified: boolean }>(
                `/users/${encodeURIComponent(user.uid)}/verification-email`,
                { method: "POST" },
            );
            if (result.sent) {
                notify(`Verification email sent to ${user.email}.`);
                await refresh();
            } else if (result.verified) {
                notify("This email is already verified.");
                await refresh();
            }
        } catch (error) {
            onAccessError(error);
            notify(errorMessage(error));
        } finally {
            setSendingVerification(false);
        }
    }

    async function copy(value: string, label: string) {
        try {
            await navigator.clipboard.writeText(value);
            notify(`${label} copied.`);
        } catch {
            notify(
                "Could not access the clipboard. You can select and copy the account details below.",
            );
        }
    }

    function exportProfile() {
        if (!user) return;
        downloadCsv(
            [
                ["Field", "Value"],
                ["Name", user.name],
                ["Email", user.email],
                ["Account ID", user.uid || ""],
                ["Status", user.status],
                ["Roles", user.roles.join(", ")],
                ["Email verified", String(user.verified)],
                ["Country", user.country?.name || ""],
                ["Phone", user.phone || ""],
                ["Joined", user.createdAt || ""],
                [
                    "Last sign-in",
                    user.authLastSignInAt || user.lastLoginAt || "",
                ],
                ...user.apps.map((app) => [
                    `App: ${app.name}`,
                    `${app.enabled ? "Connected" : "Revoked"}; last activity: ${app.lastSeenAt || "Not recorded"}`,
                ]),
            ],
            "chefu-user-profile.csv",
        );
    }

  const copyProfileLink = () => copy(window.location.href, "Profile link");

  return { onTabKeyDown, onPhotoError: hideFailedImage, copyProfileLink, email, account, onAccessError, notify, tab, setTab, pendingChange, setPendingChange, revision, user, preview, loading, refreshing, sendingVerification, sendVerificationEmail, error, refresh, afterUpdate, copy, exportProfile };
}
