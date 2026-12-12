import { useUserDirectory } from "./use-user-directory";
import { UserDirectoryView } from "@/components/presentation/dashboard/user-directory-view";

export function UserDirectory(props: Parameters<typeof useUserDirectory>[0]) {
    return <UserDirectoryView {...useUserDirectory(props)} />;
}
