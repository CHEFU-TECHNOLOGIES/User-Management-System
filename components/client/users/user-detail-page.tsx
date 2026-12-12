"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
    ArrowLeft,
    ArrowUpRight,
    CheckCircle2,
    Copy,
    Download,
    Layers3,
    RefreshCw,
    ShieldCheck,
} from "lucide-react";
import {
    adminApi,
    errorMessage,
    initials,
    invalidateAdminReads,
    type AdminAccount,
    type UserDetail,
} from "@/lib/admin-api";
import { downloadCsv } from "@/lib/csv";
import { UserApps } from "../dashboard/user-apps";
import { UserManagementActions } from "./user-management-actions";
import { UserProfile, detailTime } from "./user-profile";
import { UserDetailSkeleton } from "./user-detail-skeleton";
import { ActionLoadingSkeleton } from "../ui/action-loading-skeleton";
import { UserHistorySkeleton } from "./user-history-skeleton";

const UserHistory = dynamic(() => import("./user-history").then((module) => module.UserHistory), { loading: () => <UserHistorySkeleton /> });
import "./user-detail.css";

export function UserDetailPage({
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
    const [user, setUser] = useState<UserDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [tab, setTab] = useState("overview");
    const [revision, setRevision] = useState(0);
    const path = `/users/detail?${new URLSearchParams({ email })}`;
    const load = useCallback(
        async (signal?: AbortSignal) => {
            setError("");
            try {
                const data = await adminApi<UserDetail>(path, { signal });
                if (!signal?.aborted) setUser(data);
            } catch (error) {
                if (signal?.aborted) return;
                onAccessError(error);
                setError(errorMessage(error));
            } finally {
                if (!signal?.aborted) setLoading(false);
            }
        },
        [path, onAccessError],
    );

    useEffect(() => {
        const controller = new AbortController();
        setUser(null);
        setLoading(true);
        void load(controller.signal);
        return () => controller.abort();
    }, [load]);

    async function refresh() {
        setRefreshing(true);
        try {
            await invalidateAdminReads(path);
            await invalidateAdminReads(
                `/audit?${new URLSearchParams({ target: email, cursor: "" })}`,
            );
            await load();
            setRevision((value) => value + 1);
        } catch (error) {
            setError(errorMessage(error));
        } finally {
            setRefreshing(false);
        }
    }

    // Mutations already invalidate cached data. Reload only this profile, not analytics.
    async function afterUpdate() {
        await load();
        setRevision((value) => value + 1);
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

    return (
        <div className="user-detail-page">
            <div className="detail-topline">
                <Link href="/?section=Users" className="detail-back">
                    <ArrowLeft size={15} /> All users
                </Link>
                <span>ACCOUNT WORKSPACE</span>
            </div>
            {loading ? (
                <UserDetailSkeleton />
            ) : (
                user && (
                    <>
                        <section className="panel user-hero">
                            <div className="user-hero-accent" />
                            <div className="user-hero-content">
                                <div className="avatar user-profile-avatar">
                                    {initials(user.name)}
                                    {user.photoURL && (
                                        <img
                                            key={user.photoURL}
                                            className="avatar-photo"
                                            src={user.photoURL}
                                            alt=""
                                            width={72}
                                            height={72}
                                            decoding="async"
                                            referrerPolicy="no-referrer"
                                            onError={(event) => {
                                                event.currentTarget.hidden = true;
                                            }}
                                        />
                                    )}
                                </div>
                                <div className="user-hero-identity">
                                    <div className="detail-button-row">
                                       
                                        {user.uid === account.uid && (
                                            <span className="detail-chip">
                                                You
                                            </span>
                                        )}
                                    </div>
                                    <h1>{user.name}</h1>
                                    <p>{user.email}</p>
                                    <div className="detail-button-row">
                                        <span
                                            className={`status-pill status-${user.status.toLowerCase()}`}
                                        >
                                            <i />
                                            {user.status}
                                        </span>
                                        <span className="detail-chip">
                                            {user.verified ? (
                                                <>
                                                    <CheckCircle2 size={12} />{" "}
                                                    Email verified
                                                </>
                                            ) : (
                                                "Email unverified"
                                            )}
                                        </span>
                                        {user.roles.map((role) => (
                                            <span
                                                className="detail-chip"
                                                key={role}
                                            >
                                                {role}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                                <div className="user-hero-tools">
                                    <button
                                        className="button button-secondary"
                                        onClick={() =>
                                            void copy(user.email, "Email")
                                        }
                                    >
                                        <Copy size={14} /> Copy email
                                    </button>
                                    <button
                                        className="button button-secondary"
                                        onClick={() =>
                                            void copy(
                                                window.location.href,
                                                "Profile link",
                                            )
                                        }
                                    >
                                        <ArrowUpRight size={14} /> Copy link
                                    </button>
                                    <button
                                        className="button button-secondary"
                                        onClick={exportProfile}
                                    >
                                        <Download size={14} /> Export
                                    </button>
                                    <button
                                        className="button button-secondary"
                                        disabled={refreshing}
                                        onClick={() => void refresh()}
                                    >
                                        <RefreshCw size={14} />
                                        {refreshing ? <ActionLoadingSkeleton label="Refreshing account" /> : "Refresh"}
                                    </button>
                                </div>
                            </div>
                            <div className="user-hero-stats">
                                <div>
                                    <span>MEMBER SINCE</span>
                                    <b>
                                        {user.createdAt
                                            ? new Date(
                                                  user.createdAt,
                                              ).toLocaleDateString("en-ZA", {
                                                  dateStyle: "medium",
                                              })
                                            : "Not recorded"}
                                    </b>
                                </div>
                                <div>
                                    <span>LAST SIGN-IN</span>
                                    <b>
                                        {detailTime(
                                            user.authLastSignInAt ||
                                                user.lastLoginAt,
                                        )}
                                    </b>
                                </div>
                                <div>
                                    <span>APP CONNECTIONS</span>
                                    <b>
                                        {
                                            user.apps.filter(
                                                (app) => app.enabled,
                                            ).length
                                        }{" "}
                                        connected{" "}
                                        <small>
                                            {" "}
                                            / {user.apps.length} recorded
                                        </small>
                                    </b>
                                </div>
                                <div>
                                    <span>ACCOUNT ID</span>
                                    <button
                                        className="detail-copy-id"
                                        disabled={!user.uid}
                                        onClick={() =>
                                            user.uid &&
                                            void copy(user.uid, "Account ID")
                                        }
                                    >
                                        <b>{user.uid || "Unavailable"}</b>
                                        <Copy size={12} />
                                    </button>
                                </div>
                            </div>
                        </section>
                        <div className="user-workspace-grid">
                            <div className="user-workspace-main">
                                <nav
                                    className="user-detail-tabs"
                                    aria-label="User details"
                                >
                                    {[
                                        ["overview", "Overview"],
                                        [
                                            "apps",
                                            `Applications (${user.apps.length})`,
                                        ],
                                        ["history", "Management history"],
                                    ].map(([value, label]) => (
                                        <button
                                            key={value}
                                            aria-current={
                                                tab === value
                                                    ? "page"
                                                    : undefined
                                            }
                                            onClick={() => setTab(value)}
                                        >
                                            {label}
                                        </button>
                                    ))}
                                </nav>
                                {tab === "overview" && (
                                    <UserProfile user={user} />
                                )}
                                {tab === "apps" && (
                                    <section className="panel user-profile-panel">
                                        <div className="detail-section-title">
                                            <Layers3 size={18} />
                                            <h2>Across the ecosystem</h2>
                                        </div>
                                        <p className="detail-muted">
                                            Apps this user has signed in to.
                                            Revoked connections remain as
                                            history.
                                        </p>
                                        <UserApps apps={user.apps} detailed />
                                        {!user.apps.length && (
                                            <div className="detail-empty">
                                                <Layers3 size={28} />
                                                <h3>No app activity yet</h3>
                                                <p>
                                                    Connections appear after the
                                                    user signs in to a Chefu
                                                    app.
                                                </p>
                                            </div>
                                        )}
                                    </section>
                                )}
                                {tab === "history" && (
                                    <UserHistory
                                        key={`${email}:${revision}`}
                                        email={email}
                                        revision={revision}
                                        onAccessError={onAccessError}
                                    />
                                )}
                                <div className="detail-footnote">
                                    <ShieldCheck size={14} />
                                    <span>
                                        Administrator access required. Changes
                                        are recorded in management history.
                                    </span>
                                </div>
                            </div>
                            <UserManagementActions
                                key={`${email}:${user.roles.join(",")}:${user.status}`}
                                user={user}
                                currentUid={account.uid}
                                onUpdated={afterUpdate}
                                onAccessError={onAccessError}
                            />
                        </div>
                    </>
                )
            )}
            {error && (
                <div className="panel inline-error" role="alert">
                    {error}{" "}
                    <button
                        disabled={refreshing}
                        onClick={() => void refresh()}
                    >
                        Retry profile
                    </button>
                </div>
            )}
        </div>
    );
}
