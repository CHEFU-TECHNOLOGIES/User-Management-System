import "server-only";

import { AdminDashboard } from "@/components/client/dashboard/admin-dashboard";
import { SessionSkeleton } from "@/components/presentation/dashboard/session-skeleton";
import { RoleReference } from "./role-reference";

export function AdminWorkspace({ userEmail }: { userEmail?: string }) {
    return (
        <AdminDashboard
            userEmail={userEmail}
            slots={{
                sessionLoading: <SessionSkeleton />,
                roleNotice: <RoleReference />,
                settingsDescription: (
                    <p>
                        Manage your profile, password, sessions, and multi-factor
                        authentication in your account.
                    </p>
                ),
                copyright: <span>© {new Date().getFullYear()} Chefu Technologies</span>,
            }}
        />
    );
}
