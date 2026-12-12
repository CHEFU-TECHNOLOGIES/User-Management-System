import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";

export function useUserRowNavigation() {
    const router = useRouter();
    return (event: MouseEvent<HTMLTableRowElement>, email: string) => {
        if ((event.target as HTMLElement).closest("a")) return;
        if (window.getSelection()?.toString()) return;
        router.push(`/users/${encodeURIComponent(email)}`);
    };
}
