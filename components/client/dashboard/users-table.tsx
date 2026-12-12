import { UsersTableView, type UsersTableProps } from "@/components/presentation/dashboard/users-table-view";
import { useUserRowNavigation } from "./use-user-row-navigation";

export function UsersTable(props: UsersTableProps) {
    const navigation = useUserRowNavigation();
    return <UsersTableView {...props} {...navigation} />;
}
