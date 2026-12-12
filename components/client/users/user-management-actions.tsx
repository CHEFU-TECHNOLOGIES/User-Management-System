import { useUserManagementActions } from "./use-user-management-actions";
import { UserManagementActionsView } from "@/components/presentation/users/user-management-actions-view";

export function UserManagementActions(props: Parameters<typeof useUserManagementActions>[0]) {
    return <UserManagementActionsView {...useUserManagementActions(props)} />;
}
