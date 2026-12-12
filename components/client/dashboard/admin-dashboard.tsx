"use client";

import type { AdminWorkspaceProps } from "@/lib/workspace-slots";
import { useAdminWorkspace } from "./use-admin-workspace";
import { AdminDashboardView } from "@/components/presentation/dashboard/admin-dashboard-view";

export function AdminDashboard(props: AdminWorkspaceProps) {
    return <AdminDashboardView {...useAdminWorkspace(props)} />;
}
