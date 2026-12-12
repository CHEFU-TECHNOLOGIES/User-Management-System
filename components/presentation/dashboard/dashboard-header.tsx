import { UserAvatar } from "../users/user-avatar";
import type { SyntheticEvent } from "react";
import { ChevronRight, Menu, Moon, Sun } from "lucide-react";
import type { AdminAccount } from "@/lib/admin-api";
import { initials } from "@/lib/format";

export function DashboardHeader({
    active,
    dark,
    account,
    onPhotoError,
    onOpenNavigation,
    navigationExpanded,
    onToggleTheme,
    onManageAccount,
}: {
    active: string;
    dark: boolean;
    account: AdminAccount;
    onPhotoError: (event: SyntheticEvent<HTMLImageElement>) => void;
    onOpenNavigation: () => void;
    navigationExpanded: boolean;
    onToggleTheme: () => void;
    onManageAccount: () => void;
}) {
    return (
        <header className="topbar">
            <button
                className="icon-button mobile-menu"
                aria-label="Toggle navigation"
                aria-controls="workspace-navigation"
                aria-expanded={navigationExpanded}
                onClick={onOpenNavigation}
            >
                <Menu size={20} />
            </button>
            <div className="breadcrumbs">
                <span>Dashboard</span>
                <ChevronRight size={14} />
                <b>{active}</b>
            </div>
            <div className="topbar-actions">
                <button
                    className="icon-button theme-toggle"
                    aria-label="Toggle color theme"
                    aria-pressed={dark}
                    onClick={onToggleTheme}
                >
                    {dark ? <Sun size={17} /> : <Moon size={17} />}
                </button>
                <button
                    className="icon-button top-avatar"
                    aria-label="Manage your account"
                    onClick={onManageAccount}
                >
                    <UserAvatar name={account.name} photoURL={account.photoURL} onPhotoError={onPhotoError} className="avatar-you" />
                </button>
            </div>
        </header>
    );
}
