import { ConfirmationDialog } from "@/components/client/ui/confirmation-dialog";
import { EmptyState } from "../ui/empty-state";
import { Blocks } from "lucide-react";
import { Plus } from "lucide-react";
import { RegisterAppForm } from "@/components/client/apps/register-app-form";
import { RegisteredAppCard } from "@/components/presentation/apps/registered-app-card";
import { AppsSkeleton } from "@/components/presentation/apps/apps-skeleton";
import "@/components/presentation/apps/apps.css";
import type { useAppsSection } from "@/components/client/apps/use-apps-section";

export function AppsSectionView({ copied, pending, setPending, confirmAction, owner, onChanged, onAccessError, creating, setCreating, secret, setSecret, copySecret, busy, data, loading, error, query, action }: ReturnType<typeof useAppsSection>) {
    return (
        <div className="apps-section">
            {pending && <ConfirmationDialog
                title={pending.action === "revoke" ? "Revoke application access" : "Rotate client secret"}
                description={pending.action === "revoke"
                    ? `Stop new sign-ins and token refreshes for ${pending.app.name}?`
                    : `Replace the client secret for ${pending.app.name}? Update its server configuration afterward.`}
                note={pending.action === "revoke" ? "Existing access tokens may remain valid until they expire." : "The new secret will be displayed once. Store it securely."}
                busy={busy} danger onConfirm={confirmAction} onCancel={() => setPending(null)} />}

            <div className="directory-heading">
                <div>
                    <h2>Applications</h2>
                    <p>
                        Register trusted origins, sign-in callbacks, and OAuth
                        access.
                    </p>
                </div>
                <button
                    className="button button-primary"
                    disabled={busy || creating}
                    onClick={() => {
                        setCreating(true);
                        setSecret("");
                    }}
                >
                    <Plus size={15} />
                    Register app
                </button>
            </div>
            {secret && (
                <section
                    className="panel app-secret"
                    aria-label="New client secret"
                >
                    <h2>Save your client secret</h2>
                    <p>
                        Shown once and never stored in the dashboard cache.
                        Store it securely on the app’s server.
                    </p>
                    <code>{secret}</code>
                    {copied && <p role="status">Client secret copied to clipboard.</p>}
                    <div className="dialog-actions">
                        <button
                            className="button button-secondary"
                            onClick={copySecret}
                        >
                            {copied ? "Copied" : "Copy secret"}
                        </button>
                        <button
                            className="button button-secondary"
                            onClick={() => setSecret("")}
                        >
                            Dismiss
                        </button>
                    </div>
                </section>
            )}
            {creating && (
                <RegisterAppForm
                    owner={owner}
                    onCancel={() => setCreating(false)}
                    onAccessError={onAccessError}
                    onRegistered={(value) => {
                        setCreating(false);
                        setSecret(value || "");
                        onChanged();
                    }}
                />
            )}
            {error && (
                <div className="inline-error" role="alert">
                    {error}{" "}
                    <button
                        disabled={loading || busy}
                        onClick={query.refetch}
                    >
                        Retry
                    </button>
                </div>
            )}
            {loading && !data && <AppsSkeleton />}
            {data && (
                <>
                    <div className="apps-grid">
                        {data.dynamicApps.records.map((app) => (
                            <RegisteredAppCard
                                key={app.client_id}
                                app={app}
                                busy={busy}
                                onAction={(app, name) => void action(app, name)}
                            />
                        ))}
                    </div>
                    {!data.dynamicApps.records.length && (
                        <EmptyState icon={Blocks} title="Connect your first application" description="Register a trusted application to configure shared sign-in and OAuth access." />
                    )}
                    <p className="metric-note">
                        Showing up to {data.dynamicApps.limit} registrations,
                        newest first.
                    </p>
                    <details className="panel built-in-apps">
                        <summary>
                            Platform applications ({data.staticApps.length})
                        </summary>
                        <p>
                            Existing platform definitions are retained. Register
                            new application IDs above.
                        </p>
                        {data.staticApps.map((app) => (
                            <div className="builtin-app" key={app.id}>
                                <b>{app.name}</b>
                                <code>{app.id}</code>
                                <span>{app.origins.join(", ")}</span>
                            </div>
                        ))}
                    </details>
                </>
            )}
        </div>
    );
}
