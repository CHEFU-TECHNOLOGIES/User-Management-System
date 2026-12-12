import { useUserDetailPage } from "./use-user-detail-page";
import { UserDetailPageView } from "@/components/presentation/users/user-detail-page-view";

export function UserDetailPage(props: Parameters<typeof useUserDetailPage>[0]) {
    return <UserDetailPageView {...useUserDetailPage(props)} />;
}
