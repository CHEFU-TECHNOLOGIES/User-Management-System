import { useEffect, useRef, useState } from "react";
import { useAdminQuery } from "../dashboard/use-admin-query";
import { adminApi, errorMessage } from "@/lib/admin-api";
import type { AppsResult, RegisteredApp } from "@/lib/apps";

export function useAppsSection({
    owner,
    revision,
    onChanged,
    onAccessError,
}: {
    owner: string;
    revision: number;
    onChanged: () => void;
    onAccessError: (error: unknown) => void;
}) {

    const [creating, setCreating] = useState(false);
    const [secret, setSecret] = useState("");
    const [copied, setCopied] = useState(false);
    useEffect(() => { setCopied(false); }, [secret]);
    const [actionError, setError] = useState("");
    const [pending, setPending] = useState<{ app: RegisteredApp; action: "revoke" | "rotate-secret" } | null>(null);
    const locked = useRef(false);
    const [busy, setBusy] = useState(false);
    const query = useAdminQuery<AppsResult>("/apps", onAccessError, revision);
    const data = query.data;
    const loading = query.loading || query.fetching;
    const error = actionError || (query.error ? errorMessage(query.error) : "");

    async function action(app: RegisteredApp, action: "approve" | "revoke" | "rotate-secret") {
        if (busy || locked.current) return;
        if (action !== "approve") { setPending({ app, action }); return; }
        await performAction(app, action);
    }
    async function performAction(app: RegisteredApp, action: "approve" | "revoke" | "rotate-secret") {
        if (locked.current) return;
        locked.current = true;
        setBusy(true);
        setError("");
        setSecret("");
        try {
            const result = await adminApi<{ secret?: string }>(
                `/apps/${encodeURIComponent(app.client_id)}/${action}`,
                { method: "POST" },
            );
            if (result.secret) setSecret(result.secret);
            onChanged();
        } catch (error) {
            onAccessError(error);
            setError(errorMessage(error));
        } finally {
            locked.current = false;
            setPending(null);
            setBusy(false);
        }
    }
    const confirmAction = () => pending ? performAction(pending.app, pending.action) : Promise.resolve();
    async function copySecret() {
        try { await navigator.clipboard.writeText(secret); setCopied(true); }
        catch { setError("Copy failed. Select and copy the secret manually."); }
    }

  return { copied, pending, setPending, confirmAction, owner, onChanged, onAccessError, creating, setCreating, secret, setSecret, copySecret, busy, data, loading, error, query, action };
}
