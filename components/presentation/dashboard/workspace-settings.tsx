import { ArrowUpRight, ShieldCheck, Sun, Moon } from "lucide-react";
import type { ReactNode } from "react";
import type { AdminAccount } from "@/lib/admin-api";
import { UserAvatar } from "../users/user-avatar";

export function WorkspaceSettings({ account, dark, onManageAccount, onToggleTheme, description }: {
    account: AdminAccount; dark: boolean; description: ReactNode;
    onManageAccount: () => void; onToggleTheme: () => void;
}) {
    return <div className="settings-stack">
        <section className="panel settings-panel">
            <div className="detail-section-title"><ShieldCheck size={19} /><h2>Administrator account</h2></div>
            <div className="settings-identity"><UserAvatar name={account.name} /><div><b>{account.name}</b><p>{account.email}</p></div></div>
            {description}
            <button className="button button-secondary" onClick={onManageAccount}>Open Account <ArrowUpRight size={15} /></button>
        </section>
        <section className="panel settings-panel">
            <h2>Appearance</h2><p>Choose a comfortable theme for this browser. Your preference stays on this device.</p>
            <button className="theme-choice" role="switch" aria-checked={dark} aria-label="Dark theme" onClick={onToggleTheme}>
                {dark ? <Moon size={19} /> : <Sun size={19} />}<span><b>{dark ? "Dark" : "Light"} theme</b><small>Switch to {dark ? "light" : "dark"}</small></span>
                <span className={`switch-track ${dark ? "switch-on" : ""}`} aria-hidden="true"><i /></span>
            </button>
        </section>
    </div>;
}
