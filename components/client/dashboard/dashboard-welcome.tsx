import { useDashboardWelcome } from "./use-dashboard-welcome";
import { DashboardWelcomeView } from "@/components/presentation/dashboard/dashboard-welcome-view";

export function DashboardWelcome(props: Parameters<typeof useDashboardWelcome>[0]) {
    return <DashboardWelcomeView {...useDashboardWelcome(props)} />;
}
