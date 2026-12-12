import { UserAvatar } from "@/components/presentation/users/user-avatar";
import type { SyntheticEvent } from "react";
import type { AdminAccount } from "@/lib/admin-api";
import { initials } from "@/lib/format";
import { navGroups } from "@/lib/constants";
import { LogOut, X } from "lucide-react";

export function DashboardSidebar({
    active,
    account,
    onPhotoError,
    mobileOpen,
    isMobile,
    onClose,
    onNavigate,
    onSignOut,
}: {
    active: string;
    account: AdminAccount;
    onPhotoError: (event: SyntheticEvent<HTMLImageElement>) => void;
    mobileOpen: boolean;
    isMobile: boolean;
    onClose: () => void;
    onNavigate: (name: string) => void;
    onSignOut: () => void;
}) {
    return (
        <aside
            id="workspace-navigation"
            className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}
            inert={isMobile && !mobileOpen}
            role={mobileOpen ? "dialog" : undefined}
            aria-modal={mobileOpen ? true : undefined}
            aria-label="Workspace navigation"
        >
            <button
                className="icon-button mobile-close"
                aria-label="Close navigation"
                onClick={onClose}
            >
                <X size={18} />
            </button>
            <div className="brand">
                <span className="brand-copy">
                    <b>Chefu Technologies</b>
                    <small>Identity workspace</small>
                </span>
            </div>
            <nav aria-label="Main navigation" className="side-nav">
                {navGroups.map((group) => (
                    <section className="nav-group" key={group.label}>
                        <p className="nav-label">{group.label}</p>
                        {group.items.map((item) => (
                            <button
                                key={item.name}
                                title={item.name}
                                aria-label={item.name}
                                aria-current={
                                    active === item.name ? "page" : undefined
                                }
                                onClick={() => onNavigate(item.name)}
                                className={`nav-item ${active === item.name ? "nav-active" : ""}`}
                            >
                                <item.icon size={17} strokeWidth={1.8} />
                                <span>{item.name}</span>
                            </button>
                        ))}
                    </section>
                ))}
            </nav>
            <div className="sidebar-bottom">
                <div className="user-account">
                    <UserAvatar
                        name={account.name}
                        photoURL={account.photoURL}
                        onPhotoError={onPhotoError}
                        className="avatar-you"
                    />
                    <div className="account-copy">
                        <b>{account.name}</b>
                        <small>Administrator</small>
                    </div>
                    <button
                        className="icon-button account-menu"
                        aria-label="Sign out"
                        onClick={onSignOut}
                    >
                        <LogOut size={18} />
                    </button>
                </div>
            </div>
        </aside>
    );
}
