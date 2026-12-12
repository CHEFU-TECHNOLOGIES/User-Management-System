"use client";

import { useCallback, useEffect, useState } from "react";
import {
  adminApi,
  errorMessage,
  isAccessError,
  invalidateAdminReads,
  type AdminAccount,
  type Summary,
} from "@/lib/admin-api";

export function useDashboard(includeSummary = true) {
  const [account, setAccount] = useState<AdminAccount | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [access, setAccess] = useState<number | null>(null);
  const [sessionError, setSessionError] = useState("");
  const [summaryError, setSummaryError] = useState("");
  const [sessionLoading, setSessionLoading] = useState(true);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [days, setDays] = useState(30);
  const [revision, setRevision] = useState(0);
  const changeDays = useCallback((value: number) => {
    if (value === days) return;
    setSummary(null);
    setDays(value);
  }, [days]);
  const reload = useCallback(async () => {
    setSessionLoading(true);
    await invalidateAdminReads();
    setRevision((value) => value + 1);
  }, []);
  const refreshData = useCallback(() => {
    setRevision((value) => value + 1);
  }, []);
  const handleAccess = useCallback((error: unknown) => {
    if (!isAccessError(error)) return;
    setAccess(error.status);
    setAccount(null);
    setSummary(null);
  }, []);

  useEffect(() => {
    const clear = () => {
      setAccount(null);
      setSummary(null);
      setAccess(401);
      setSessionLoading(false);
      setSummaryLoading(false);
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
        if (controller.signal.aborted) return;
        setAccount(data);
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

  useEffect(() => {
    if (!includeSummary || !account) return;
    const controller = new AbortController();
    setSummaryLoading(true);
    setSummaryError("");
    void adminApi<Summary>(`/summary?days=${days}`, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setSummary(data);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        handleAccess(error);
        setSummaryError(errorMessage(error));
      })
      .finally(() => {
        if (!controller.signal.aborted) setSummaryLoading(false);
      });
    return () => controller.abort();
  }, [account?.uid, days, revision, includeSummary, handleAccess]);

  return {
    account,
    summary,
    access,
    error: sessionError || (includeSummary ? summaryError : ""),
    loading: sessionLoading || (includeSummary && summaryLoading),
    days,
    setDays: changeDays,
    reload,
    refreshData,
    revision,
    handleAccess,
  };
}
