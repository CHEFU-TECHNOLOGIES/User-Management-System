"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { adminApi, openAccount } from "@/lib/admin-api";
import { DashboardSidebar } from "./dashboard-sidebar";
import { DashboardHeader } from "./dashboard-header";
import { DashboardWelcome } from "./dashboard-welcome";
import { useDashboard } from "./use-dashboard";
import { SessionSkeleton } from "./session-skeleton";
import { UserDetailSkeleton } from "../users/user-detail-skeleton";
import { DashboardMetricsSkeleton } from "./dashboard-metrics-skeleton";
import { UserGrowthChartSkeleton } from "./user-growth-chart-skeleton";
import { RoleDistributionSkeleton } from "./role-distribution-skeleton";
import { UserDirectorySkeleton } from "./user-directory-skeleton";
import { AuditPanelSkeleton } from "./audit-panel-skeleton";
import { AppsSkeleton } from "../apps/apps-skeleton";

const DashboardMetrics = dynamic(() => import("./dashboard-metrics").then((module) => module.DashboardMetrics), { loading: () => <DashboardMetricsSkeleton /> });
const UserGrowthChart = dynamic(() => import("./user-growth-chart").then((module) => module.UserGrowthChart), { loading: () => <UserGrowthChartSkeleton /> });
const RoleDistribution = dynamic(() => import("./role-distribution").then((module) => module.RoleDistribution), { loading: () => <RoleDistributionSkeleton /> });
const UserDirectory = dynamic(() => import("./user-directory").then((module) => module.UserDirectory), { loading: () => <UserDirectorySkeleton /> });
const AuditLog = dynamic(() => import("./audit-log").then((module) => module.AuditLog), { loading: () => <AuditPanelSkeleton /> });
const AppsSection = dynamic(() => import("../apps/apps-section").then((module) => module.AppsSection), { loading: () => <AppsSkeleton /> });

const UserDetailPage = dynamic(() => import("../users/user-detail-page").then((module) => module.UserDetailPage), { loading: () => <UserDetailSkeleton /> });

export function AdminDashboard({ userEmail }: { userEmail?: string }) {
    const router = useRouter();
    const [active, setActive] = useState(userEmail ? "Users" : "Overview");
    const [sectionReady, setSectionReady] = useState(!!userEmail);
    const showAnalytics = sectionReady && (active === "Overview" || active === "Analytics");
    const showUsers = sectionReady && ["Overview", "Users", "Roles & permissions"].includes(active);
    const dashboard = useDashboard(!userEmail && showAnalytics);
    const { account, summary, access, error, loading, reload, handleAccess } =
        dashboard;
    const [auditVisited, setAuditVisited] = useState(false);
    const [auditRevision, setAuditRevision] = useState(dashboard.revision);
    const [dark, setDark] = useState(false);
    const [notice, setNotice] = useState("");
    const [mobileOpen, setMobileOpen] = useState(false);
    const noticeTimer = useRef<number | undefined>(undefined);
    useEffect(() => {
        setDark(localStorage.getItem("chefu-admin-theme") === "dark");
        const section = new URLSearchParams(window.location.search).get("section");
        if (!userEmail && section) {
            setActive(section);
            if (section === "Audit logs") setAuditVisited(true);
        }
        setSectionReady(true);
    }, [userEmail]);
    // Start only the requested view's read while its component bundle downloads.
    // adminApi gates this on the shared session and deduplicates with the mounted view.
    useEffect(() => {
        const path = userEmail
            ? `/users/detail?${new URLSearchParams({ email: userEmail })}`
            : showUsers ? `/users?${new URLSearchParams({ limit: "25", search: "", cursor: "" })}` : null;
        if (path) void adminApi(path).catch(() => { /* The view displays the cached error and retry control. */ });
    }, [userEmail, showUsers]);
    useEffect(() => () => window.clearTimeout(noticeTimer.current), []);
    const toggleTheme = () =>
        setDark((current) => {
            localStorage.setItem(
                "chefu-admin-theme",
                current ? "light" : "dark",
            );
            return !current;
        });
    const notify = (message: string) => {
        window.clearTimeout(noticeTimer.current);
        setNotice(message);
        noticeTimer.current = window.setTimeout(() => setNotice(""), 4000);
    };

    if (!account || access)
        return (
            <main className="access-screen">
                <section className="panel access-panel">
                    <h1>User Management</h1>
                    {loading ? (
                        <SessionSkeleton />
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
                                    onClick={() => void openAccount("/login")}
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
        <div className={`app-shell ${dark ? "theme-dark" : ""}`}>
            <DashboardSidebar
                active={active}
                account={account}
                mobileOpen={mobileOpen}
                onNavigate={(name) => {
                    if (userEmail) {
                        setMobileOpen(false);
                        router.push(`/?section=${encodeURIComponent(name)}`);
                        return;
                    }
                    setActive(name);
                    if (name === "Audit logs") {
                        setAuditVisited(true);
                        setAuditRevision(dashboard.revision);
                    }
                    setMobileOpen(false);
                }}
            />
            {mobileOpen && (
                <button
                    className="mobile-scrim"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close navigation"
                />
            )}
            <main className="main-area">
                <DashboardHeader
                    active={userEmail ? "User details" : active}
                    account={account}
                    dark={dark}
                    onOpenNavigation={() => setMobileOpen(true)}
                    onToggleTheme={toggleTheme}
                />
                <div className="page-content">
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
                    {userEmail && <UserDetailPage email={userEmail} account={account} onAccessError={handleAccess} notify={notify} />}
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
                        <div className="notice-strip">
                            <p>
                                View account roles and filter users by role below.
                            </p>
                        </div>
                    )}
                    {!userEmail && showUsers && (
                        <UserDirectory
                            revision={dashboard.revision}
                            onAccessError={handleAccess}
                            notify={notify}
                        />
                    )}
                    {auditVisited && (
                        <div hidden={active !== "Audit logs"}>
                            <AuditLog
                                revision={auditRevision}
                                onAccessError={handleAccess}
                            />
                        </div>
                    )}
                    {active === "Apps" && (
                        <AppsSection
                            owner={account.email}
                            revision={dashboard.revision}
                            onChanged={dashboard.refreshData}
                            onAccessError={handleAccess}
                        />
                    )}
                    {active === "Settings" && (
                        <section className="panel settings-panel">
                            <h2>Your account</h2>
                            <p>
                                {account.name} · {account.email}
                            </p>
                            <p>
                                Manage your profile, password, sessions, and
                                multi-factor authentication in your account.
                            </p>
                            <div className="dialog-actions">
                                <button
                                    className="button button-primary"
                                    onClick={() => void openAccount("/account")}
                                >
                                    Open Account
                                </button>
                                <button
                                    className="button button-secondary"
                                    onClick={toggleTheme}
                                >
                                    Use {dark ? "light" : "dark"} theme
                                </button>
                            </div>
                        </section>
                    )}
                    <footer className="page-footer">
                        <span>
                            © {new Date().getFullYear()} Chefu Technologies
                        </span>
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
                        {notice}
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
