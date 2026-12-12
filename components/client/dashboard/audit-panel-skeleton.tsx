"use client";

import { AuditLogSkeleton } from "./audit-log-skeleton";

export function AuditPanelSkeleton() {
    return <section className="panel audit-panel">
        <div className="table-scroll"><table className="users-table"><tbody><AuditLogSkeleton /></tbody></table></div>
    </section>;
}
