import { workspaceDescriptions } from "@/lib/workspace-copy";
import { ActionLoadingSkeleton } from "@/components/presentation/ui/action-loading-skeleton";
import { ArrowRight, RefreshCw, X } from "lucide-react";
import { formatNumber } from "@/lib/format";
import type { useDashboardWelcome } from "@/components/client/dashboard/use-dashboard-welcome";

export function DashboardWelcomeView({ active, account, summary, loading, onRefresh, onViewUsers, today, noticeDismissed, setNoticeDismissed }: ReturnType<typeof useDashboardWelcome>) {
    return (
        <>
            <div className="welcome-row">
                <div>
                    <div className="eyebrow">
                        <span className="eyebrow-line" />
                        {today}
                    </div>
                    <h1>
                        {active === "Overview"
                            ? `Welcome, ${account.name.split(" ")[0]}`
                            : active}
                    </h1>
                    <p className="page-subtitle">
                        {workspaceDescriptions[active] || "Manage accounts and administrator access."}
                    </p>
                </div>
                <div className="welcome-actions">
                    <button
                        className="button button-secondary"
                        onClick={onRefresh}
                        disabled={loading}
                    >
                        <RefreshCw
                            size={15}
                            className={loading ? "spin" : ""}
                        />
                        {loading ? <ActionLoadingSkeleton label="Refreshing dashboard" /> : "Refresh"}
                    </button>
                </div>
            </div>
            {active === "Overview" && summary && !noticeDismissed && (
                <div className="notice-strip">
                    <p>
                        <b>{formatNumber(summary.newUsers)} new accounts</b>{" "}
                        joined during the last 30 days.{" "}
                        <button onClick={onViewUsers}>
                            View users <ArrowRight size={13} />
                        </button>
                    </p>
                    <button
                        type="button"
                        className="notice-close"
                        aria-label="Dismiss new accounts notice"
                        onClick={() => setNoticeDismissed(true)}
                    >
                        <X size={15} />
                    </button>
                </div>
            )}
        </>
    );
}
