import { useUserHistory } from "./use-user-history";
import { UserHistoryView } from "@/components/presentation/users/user-history-view";

export function UserHistory(props: Parameters<typeof useUserHistory>[0]) {
    return <UserHistoryView {...useUserHistory(props)} />;
}
