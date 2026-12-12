import { useCallback, useEffect, useRef, useState } from "react";

export function useWorkspaceNavigation() {
    const trigger = useRef<HTMLElement | null>(null);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [isMobile, setIsMobile] = useState(false);
    const [collapsed, setCollapsed] = useState(false);
    useEffect(() => { setCollapsed(localStorage.getItem("chefu-admin-nav") === "collapsed"); }, []);
    useEffect(() => {
        const media = window.matchMedia("(max-width:850px)");
        const update = () => setIsMobile(media.matches);
        update(); media.addEventListener("change", update);
        return () => media.removeEventListener("change", update);
    }, []);
    const toggleNavigation = useCallback(() => {
        if (window.matchMedia("(max-width:850px)").matches) {
            trigger.current = document.activeElement as HTMLElement | null;
            setMobileOpen((value) => !value);
        }
        else setCollapsed((value) => {
            localStorage.setItem("chefu-admin-nav", value ? "expanded" : "collapsed");
            return !value;
        });
    }, []);
    useEffect(() => {
        if (!mobileOpen) return;
        const panel = document.getElementById("workspace-navigation");
        const previous = trigger.current || document.activeElement as HTMLElement | null;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        const focusable = () => Array.from(panel?.querySelectorAll<HTMLElement>("button:not(:disabled),a[href]") || [])
            .filter((node) => node.getClientRects().length);
        focusable()[0]?.focus();
        const keydown = (event: KeyboardEvent) => {
            if (event.key === "Escape") { event.preventDefault(); setMobileOpen(false); }
            if (event.key !== "Tab") return;
            const elements = focusable(), first = elements[0], last = elements.at(-1);
            if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
            if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
        };
        const resize = () => { if (!window.matchMedia("(max-width:850px)").matches) setMobileOpen(false); };
        document.addEventListener("keydown", keydown);
        window.addEventListener("resize", resize);
        return () => {
            document.removeEventListener("keydown", keydown);
            window.removeEventListener("resize", resize);
            document.body.style.overflow = previousOverflow;
            previous?.focus();
        };
    }, [mobileOpen]);
    return { mobileOpen, setMobileOpen, collapsed, toggleNavigation, isMobile };
}
