import { useEffect, useState } from "react";
import type { AdminAccount, Summary } from "@/lib/admin-api";

export function useDashboardWelcome({
    active,
    account,
    summary,
    loading,
    onRefresh,
    onViewUsers,
}: {
    active: string;
    account: AdminAccount;
    summary: Summary | null;
    loading: boolean;
    onRefresh: () => void;
    onViewUsers: () => void;
}) {
    const [today, setToday] = useState("");
    const [noticeDismissed, setNoticeDismissed] = useState(false);
    useEffect(
        () =>
            setToday(
                new Date().toLocaleDateString("en-ZA", {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                }),
            ),
        [],
    );
  return { active, account, summary, loading, onRefresh, onViewUsers, today, noticeDismissed, setNoticeDismissed };
}
