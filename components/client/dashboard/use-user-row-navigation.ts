import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import { adminApi } from "@/lib/admin-api";

export function useUserRowNavigation() {
    const router = useRouter();
    const prefetch = (email: string) => {
        const path = `/users/detail?${new URLSearchParams({ email })}`;
        router.prefetch(`/users/${encodeURIComponent(email)}`);
        void adminApi(path).catch(() => undefined);
    };
    const onRowClick = (event: MouseEvent<HTMLTableRowElement>, email: string) => {
        if ((event.target as HTMLElement).closest("a")) return;
        if (window.getSelection()?.toString()) return;
        router.push(`/users/${encodeURIComponent(email)}`);
    };
    return { prefetch, onRowClick };
}
