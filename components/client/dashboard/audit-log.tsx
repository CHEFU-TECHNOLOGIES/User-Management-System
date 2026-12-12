import { useAuditLog } from "./use-audit-log";
import { AuditLogView } from "@/components/presentation/dashboard/audit-log-view";

export function AuditLog(props: Parameters<typeof useAuditLog>[0]) {
    return <AuditLogView {...useAuditLog(props)} />;
}
