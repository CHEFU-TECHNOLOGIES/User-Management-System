import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useAdminQuery } from "./use-admin-query";
import { getAdminSession, getServerAdminSession, setAdminSession, subscribeAdminSession } from "@/lib/admin-session";
import {
  adminApi,
  errorMessage,
  isAccessError,
  invalidateAdminReads,
  type AdminAccount,
  type Summary,
  retryAdminSession,
} from "@/lib/admin-api";

export function useDashboard(includeSummary = true) {
  const account = useSyncExternalStore(subscribeAdminSession, getAdminSession, getServerAdminSession);
  const [access, setAccess] = useState<number | null>(null);
  const [sessionError, setSessionError] = useState("");
  const [sessionLoading, setSessionLoading] = useState(true);
  const [days, setDays] = useState(30);
  const [revision, setRevision] = useState(0);
  const changeDays = useCallback((value: number) => {
    if (value === days) return;
    setDays(value);
  }, [days]);
  const reload = useCallback(async () => {
    setSessionLoading(true);
    if (!account) retryAdminSession();
    await invalidateAdminReads();
    setRevision((value) => value + 1);
  }, [account]);
  const refreshData = useCallback(() => {
    setRevision((value) => value + 1);
  }, []);
  const handleAccess = useCallback((error: unknown) => {
    if (!isAccessError(error)) return;
    setAccess(error.status);
    setAdminSession(null);
  }, []);

  useEffect(() => {
    const clear = (event: Event) => {
      setAdminSession(null);
      setAccess((event as CustomEvent<number>).detail === 403 ? 403 : 401);
      setSessionLoading(false);
    };
    window.addEventListener("chefu-admin-session-cleared", clear);
    return () => window.removeEventListener("chefu-admin-session-cleared", clear);
  }, []);

  // Validate identity independently of analytics. Changing tabs or chart range
  // must not reset the account or hold the directory behind a summary request.
  useEffect(() => {
    const controller = new AbortController();
    setSessionLoading(true);
    setSessionError("");
    void adminApi<AdminAccount>("/session", { signal: controller.signal })
      .then((data) => {
        // An intervening logout/401 must win over a cached promise callback.
        if (controller.signal.aborted || getAdminSession() !== data) return;
        setAccess(null);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        handleAccess(error);
        setSessionError(errorMessage(error));
      })
      .finally(() => {
        if (!controller.signal.aborted) setSessionLoading(false);
      });
    return () => controller.abort();
  }, [revision, handleAccess]);

  const summaryQuery = useAdminQuery<Summary>(includeSummary && account ? `/summary?days=${days}` : null, handleAccess, revision);
  const summary = summaryQuery.data || null;

  return {
    account,
    summary,
    access,
    error: sessionError || (summaryQuery.error ? errorMessage(summaryQuery.error) : ""),
    loading: sessionLoading || summaryQuery.loading || summaryQuery.fetching,
    checkingSession: sessionLoading && !account && !access,
    days,
    setDays: changeDays,
    reload,
    refreshData,
    revision,
    handleAccess,
  };
}
