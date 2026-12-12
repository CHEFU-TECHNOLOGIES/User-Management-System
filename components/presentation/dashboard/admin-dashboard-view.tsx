import dynamic from "next/dynamic";
import { CheckCircle2, ShieldCheck, X } from "lucide-react";

import { WorkspaceSettings } from "./workspace-settings";
import { DashboardSidebar } from "@/components/presentation/dashboard/dashboard-sidebar";
import { DashboardHeader } from "@/components/presentation/dashboard/dashboard-header";
import { DashboardWelcome } from "@/components/client/dashboard/dashboard-welcome";
import { UserDetailSkeleton } from "@/components/presentation/users/user-detail-skeleton";
import { DashboardMetricsSkeleton } from "@/components/presentation/dashboard/dashboard-metrics-skeleton";
import { UserGrowthChartSkeleton } from "@/components/presentation/dashboard/user-growth-chart-skeleton";
import { RoleDistributionSkeleton } from "@/components/presentation/dashboard/role-distribution-skeleton";
import { UserDirectorySkeleton } from "@/components/presentation/dashboard/user-directory-skeleton";
import { AuditPanelSkeleton } from "@/components/presentation/dashboard/audit-panel-skeleton";
import { AppsSkeleton } from "@/components/presentation/apps/apps-skeleton";

const DashboardMetrics = dynamic(() => import("@/components/presentation/dashboard/dashboard-metrics").then((module) => module.DashboardMetrics), { loading: () => <DashboardMetricsSkeleton /> });
const UserGrowthChart = dynamic(() => import("@/components/presentation/dashboard/user-growth-chart").then((module) => module.UserGrowthChart), { loading: () => <UserGrowthChartSkeleton /> });
const RoleDistribution = dynamic(() => import("@/components/presentation/dashboard/role-distribution").then((module) => module.RoleDistribution), { loading: () => <RoleDistributionSkeleton /> });
const UserDirectory = dynamic(() => import("@/components/client/dashboard/user-directory").then((module) => module.UserDirectory), { loading: () => <UserDirectorySkeleton /> });
const AuditLog = dynamic(() => import("@/components/client/dashboard/audit-log").then((module) => module.AuditLog), { loading: () => <AuditPanelSkeleton /> });
const AppsSection = dynamic(() => import("@/components/client/apps/apps-section").then((module) => module.AppsSection), { loading: () => <AppsSkeleton /> });

const UserDetailPage = dynamic(() => import("@/components/client/users/user-detail-page").then((module) => module.UserDetailPage), { loading: () => <UserDetailSkeleton /> });

import type { useAdminWorkspace } from "@/components/client/dashboard/use-admin-workspace";

export function AdminDashboardView({ collapsed, toggleNavigation, isMobile, onPhotoError, signIn, signOut, manageAccount, openAccountWindow, userEmail, slots, dashboard, account, summary, access, error, loading, checkingSession, reload, handleAccess, active, setActive, showAnalytics, showUsers, auditVisited, auditRevision, dark, notice, setNotice, mobileOpen, setMobileOpen, toggleTheme, notify, navigate }: ReturnType<typeof useAdminWorkspace>) {
    if (!account || access)
        return (
            <main className="access-screen">
                <section className="panel access-panel">
                    <span className="brand-mark" aria-hidden="true">C</span>
                    <h1>User Management</h1>
                    {checkingSession ? (
                        slots.sessionLoading
                    ) : (
                        <>
                            <p role={error ? "alert" : undefined}>
                                {access === 401
                                    ? "Sign in with your administrator account to continue."
                                    : access === 403
                                      ? "This account does not have administrator access."
                                      : error || "Sign in to manage accounts."}
                            </p>
                            <div className="dialog-actions">
                                <button
                                    className="button button-primary"
                                    onClick={signIn}
                                >
                                    {access === 403
                                        ? "Choose another account"
                                        : "Sign in"}
                                </button>
                                <button
                                    className="button button-secondary"
                                    onClick={reload}
                                >
                                    Retry connection
                                </button>
                            </div>
                        </>
                    )}
                </section>
            </main>
        );

    return (
        <div className={`app-shell ${dark ? "theme-dark" : ""} ${collapsed ? "sidebar-collapsed" : ""}`}>
            <a className="skip-link" href="#main-content">Skip to content</a>
            <DashboardSidebar
                active={active}
                account={account}
                mobileOpen={mobileOpen}
                isMobile={isMobile}
                onClose={() => setMobileOpen(false)}
                onNavigate={navigate}
                onSignOut={signOut}
                onPhotoError={onPhotoError}
            />
            {mobileOpen && (
                <button
                    className="mobile-scrim"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close navigation"
                />
            )}
            <main className="main-area" inert={mobileOpen}>
                <DashboardHeader
                    active={userEmail ? "User details" : active}
                    account={account}
                    dark={dark}
                    onOpenNavigation={toggleNavigation}
                    navigationExpanded={isMobile ? mobileOpen : !collapsed}
                    onToggleTheme={toggleTheme}
                    onManageAccount={openAccountWindow}
                    onPhotoError={onPhotoError}
                />
                <div className="page-content" id="main-content" tabIndex={-1}>
                    {!userEmail && (
                    <DashboardWelcome
                        active={active}
                        account={account}
                        summary={summary}
                        loading={loading}
                        onRefresh={reload}
                        onViewUsers={() => {
                            setActive("Users");
                        }}
                    />
                    )}
                    {error && (
                        <div className="inline-error" role="alert">
                            {error}{" "}
                            <button onClick={reload} disabled={loading}>
                                Retry
                            </button>
                        </div>
                    )}
                    {userEmail && <UserDetailPage key={`${account.uid}:${userEmail}`} email={userEmail} account={account} onAccessError={handleAccess} notify={notify} />}
                    {!userEmail && showAnalytics && (
                        <>
                            <DashboardMetrics summary={summary} loading={loading && !summary} />
                            <section className="analytics-grid">
                                <UserGrowthChart
                                    loading={loading && !summary}
                                    summary={summary}
                                    days={dashboard.days}
                                    onRangeChange={dashboard.setDays}
                                />
                                <RoleDistribution summary={summary} loading={loading && !summary} />
                            </section>
                        </>
                    )}
                    {!userEmail && active === "Roles & permissions" && (
                        slots.roleNotice
                    )}
                    {!userEmail && showUsers && (
                        <UserDirectory
                            key={account.uid}
                            revision={dashboard.revision}
                            onAccessError={handleAccess}
                            notify={notify}
                        />
                    )}
                    {auditVisited && (
                        <div hidden={active !== "Audit logs"}>
                            <AuditLog
                                key={account.uid}
                                enabled={active === "Audit logs"}
                                revision={auditRevision}
                                onAccessError={handleAccess}
                            />
                        </div>
                    )}
                    {active === "Apps" && (
                        <AppsSection
                            key={account.uid}
                            owner={account.email}
                            revision={dashboard.revision}
                            onChanged={dashboard.refreshData}
                            onAccessError={handleAccess}
                        />
                    )}
                    {active === "Settings" && (
                        <WorkspaceSettings account={account} dark={dark} onManageAccount={manageAccount}
                            onToggleTheme={toggleTheme} description={slots.settingsDescription} />
                    )}
                    <footer className="page-footer">
                        {slots.copyright}
                        {summary && (
                            <span>
                                Updated{" "}
                                {new Date(
                                    summary.generatedAt,
                                ).toLocaleTimeString("en-ZA")}
                            </span>
                        )}
                    </footer>
                </div>
                {notice && (
                    <div className="toast" role="status">
                        <CheckCircle2 size={18} aria-hidden="true" />{notice}
                        <button
                            aria-label="Dismiss notification"
                            onClick={() => setNotice("")}
                        >
                            <X size={14} />
                        </button>
                    </div>
                )}
            </main>
        </div>
    );
}
