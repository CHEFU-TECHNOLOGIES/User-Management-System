import { Inbox, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function EmptyState({ title, description, icon: Icon = Inbox, action }: {
    title: string; description: string; icon?: LucideIcon; action?: ReactNode;
}) {
    return <div className="empty-state-view">
        <span className="empty-state-icon"><Icon size={20} aria-hidden="true" /></span>
        <h3>{title}</h3><p>{description}</p>{action}
    </div>;
}
