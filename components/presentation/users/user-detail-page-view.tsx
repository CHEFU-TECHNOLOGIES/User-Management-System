import type { useUserDetailPage } from "@/components/client/users/use-user-detail-page";
import { UserManagementActions } from "@/components/client/users/user-management-actions";
import { UserApps } from "@/components/presentation/dashboard/user-apps";
import { ActionLoadingSkeleton } from "@/components/presentation/ui/action-loading-skeleton";
import { UserAvatar } from "@/components/presentation/users/user-avatar";
import { UserDetailPreview } from "@/components/presentation/users/user-detail-preview";
import { UserDetailSkeleton } from "@/components/presentation/users/user-detail-skeleton";
import "@/components/presentation/users/user-detail.css";
import { UserHistorySkeleton } from "@/components/presentation/users/user-history-skeleton";
import { UserMutationPending } from "@/components/presentation/users/user-mutation-pending";
import { UserProfile } from "@/components/presentation/users/user-profile";
import { UserStatusBadge } from "@/components/presentation/users/user-status-badge";
import { detailTime } from "@/lib/user-presentation";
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
import dynamic from "next/dynamic";
import Link from "next/link";
const UserHistory = dynamic(
    () =>
        import("@/components/client/users/user-history").then(
            (module) => module.UserHistory,
        ),
    { loading: () => <UserHistorySkeleton /> },
);

export function UserDetailPageView({
    onTabKeyDown,
    onPhotoError,
    copyProfileLink,
    email,
    account,
    onAccessError,
    notify,
    tab,
    setTab,
    pendingChange,
    setPendingChange,
    revision,
    user,
    preview,
    loading,
    refreshing,
    sendingVerification,
    sendVerificationEmail,
    error,
    refresh,
    afterUpdate,
    copy,
    exportProfile,
}: ReturnType<typeof useUserDetailPage>) {
    return (
        <div className="user-detail-page">
            <div className="detail-topline">
                <Link href="/?section=Users" className="detail-back">
                    <ArrowLeft size={15} /> All users
                </Link>
               
            </div>
            {loading ? (
                preview ? (
                    <UserDetailPreview user={preview} />
                ) : (
                    <UserDetailSkeleton />
                )
            ) : (
                user && (
                    <>
                        <section className="panel user-hero">
                            <div className="user-hero-accent" />
                            <div className="user-hero-content">
                                <UserAvatar
                                    name={user.name}
                                    photoURL={user.photoURL}
                                    onPhotoError={onPhotoError}
                                    className="user-profile-avatar"
                                />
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
                                        <UserStatusBadge status={user.status} />
                                        <span className="detail-chip">
                                            {user.verified ? (
                                                <>
                                                    <CheckCircle2 size={12} />{" "}
                                                    Email verified
                                                </>
                                            ) : user.uid ? (
                                                <button
                                                    type="button"
                                                    className="detail-chip detail-chip-action"
                                                    disabled={sendingVerification}
                                                    onClick={() =>
                                                        void sendVerificationEmail()
                                                    }
                                                    title="Send a verification email"
                                                >
                                                    {sendingVerification
                                                        ? "Sending..."
                                                        : "Email unverified"}
                                                </button>
                                            ) : (
                                                "Email verification unavailable"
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
                                        onClick={copyProfileLink}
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
                                        {refreshing ? (
                                            <ActionLoadingSkeleton label="Refreshing account" />
                                        ) : (
                                            "Refresh"
                                        )}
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
                        {pendingChange && (
                            <UserMutationPending change={pendingChange} />
                        )}
                        <div className="user-workspace-grid">
                            <div className="user-workspace-main">
                                <nav
                                    className="user-detail-tabs"
                                    aria-label="User details"
                                    role="tablist"
                                >
                                    {[
                                        ["overview", "Profile"],
                                        ["security", "Security"],
                                        [
                                            "apps",
                                            `Applications (${user.apps.length})`,
                                        ],
                                        ["history", "Management history"],
                                    ].map(([value, label]) => (
                                        <button
                                            key={value}
                                            id={`user-tab-${value}`}
                                            role="tab"
                                            aria-controls={`user-panel-${value}`}
                                            aria-selected={tab === value}
                                            tabIndex={tab === value ? 0 : -1}
                                            onKeyDown={(event) =>
                                                onTabKeyDown(event, value)
                                            }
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
                                <div
                                    role="tabpanel"
                                    id={`user-panel-${tab}`}
                                    aria-labelledby={`user-tab-${tab}`}
                                    tabIndex={0}
                                >
                                    {tab === "overview" && (
                                        <UserProfile
                                            user={user}
                                            onUpdated={afterUpdate}
                                            notify={notify}
                                        />
                                    )}
                                    {tab === "security" && (
                                        <UserProfile
                                            user={user}
                                            section="security"
                                            onUpdated={afterUpdate}
                                            notify={notify}
                                        />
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
                                            <UserApps
                                                apps={user.apps}
                                                detailed
                                            />
                                            {!user.apps.length && (
                                                <div className="detail-empty">
                                                    <Layers3 size={28} />
                                                    <h3>No app activity yet</h3>
                                                    <p>
                                                        Connections appear after
                                                        the user signs in to a
                                                        Chefu app.
                                                    </p>
                                                </div>
                                            )}
                                        </section>
                                    )}
                                    {tab === "history" && (
                                        <UserHistory
                                            enabled={!pendingChange}
                                            key={`${email}:${revision}`}
                                            email={email}
                                            revision={revision}
                                            onAccessError={onAccessError}
                                        />
                                    )}
                                </div>
                                <div className="detail-footnote">
                                    <ShieldCheck size={14} />
                                    <span>
                                        Administrator access required. Changes
                                        are recorded in management history.
                                    </span>
                                </div>
                            </div>
                            <UserManagementActions
                                key={email}
                                user={user}
                                currentUid={account.uid}
                                onUpdated={afterUpdate}
                                onAccessError={onAccessError}
                                onPendingChange={setPendingChange}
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
