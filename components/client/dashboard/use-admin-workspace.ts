import { useWorkspaceNavigation } from "./use-workspace-navigation";
import { hideFailedImage } from "@/lib/browser-ui";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { adminApi, accountUrl, openAccount } from "@/lib/admin-api";
import { useDashboard } from "./use-dashboard";
import type { AdminWorkspaceProps } from "@/lib/workspace-slots";

export function useAdminWorkspace({ userEmail, slots }: AdminWorkspaceProps) {
    const router = useRouter();
    const [active, setActive] = useState(userEmail ? "Users" : "Overview");
    const [sectionReady, setSectionReady] = useState(!!userEmail);
    const showAnalytics = sectionReady && (active === "Overview" || active === "Analytics");
    const showUsers = sectionReady && ["Overview", "Users", "Roles & permissions"].includes(active);
    const dashboard = useDashboard(!userEmail && showAnalytics);
    const { account, summary, access, error, loading, checkingSession, reload, handleAccess } =
        dashboard;
    const [auditVisited, setAuditVisited] = useState(false);
    const [auditRevision, setAuditRevision] = useState(dashboard.revision);
    const [dark, setDark] = useState(false);
    const [notice, setNotice] = useState("");
    const { mobileOpen, setMobileOpen, collapsed, toggleNavigation, isMobile } = useWorkspaceNavigation();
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
            : showUsers ? `/users?${new URLSearchParams({ limit: "25", search: "", cursor: "", view: "directory" })}` : null;
        const controller = new AbortController();
        if (path) void adminApi(path, { signal: controller.signal }).catch(() => { /* The view displays errors. */ });
        return () => controller.abort();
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

    function navigate(name: string) {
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
    }

 const signIn = () => openAccount("/login");
 const signOut = () => openAccount("/logout");
 const manageAccount = () => openAccount("/account");
 const openAccountWindow = () => { window.open(accountUrl("/account"), "_blank", "noopener,noreferrer"); };
 return { collapsed, toggleNavigation, isMobile, onPhotoError: hideFailedImage, signIn, signOut, manageAccount, openAccountWindow, userEmail, slots, dashboard, account, summary, access, error, loading, checkingSession, reload, handleAccess, active, setActive, showAnalytics, showUsers, auditVisited, auditRevision, dark, notice, setNotice, mobileOpen, setMobileOpen, toggleTheme, notify, navigate };
}
