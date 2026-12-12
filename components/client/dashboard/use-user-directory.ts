import { useCallback, useMemo, useRef, useState } from "react";
import { getAdminQuery, errorMessage, type UserPage } from "@/lib/admin-api";
import { useAdminQuery } from "./use-admin-query";
import { downloadCsv } from "@/lib/csv";
import { countryLabel } from "@/lib/user-presentation";
import { useUserSearch } from "./use-user-search";

export type UserDirectoryProps = {
  revision: number;
  onAccessError: (error: unknown) => void;
  notify: (message: string) => void;
};
export function useUserDirectory({
  revision,
  onAccessError,
  notify,
}: UserDirectoryProps) {
  const previous = useRef<(UserPage & { path: string; search: string }) | null>(null);
  const [status, setStatus] = useState("All users");
  const [role, setRole] = useState("All roles");
  const [sortBy, setSortBy] = useState<"name" | "createdAt">("name");
  const [descending, setDescending] = useState(false);
  const [cursors, setCursors] = useState<string[]>([""]);
  const [page, setPage] = useState(0);
  const resetPage = useCallback(() => {
    setPage(0);
    setCursors([""]);
  }, []);
  const { query, search, normalizedQuery, changeQuery, submit } = useUserSearch(resetPage);
  const cursor = cursors[page] || "";
  const readPath = `/users?${new URLSearchParams({ limit: "25", search, cursor, view: "directory" })}`;

  const queryResult = useAdminQuery<UserPage>(readPath, onAccessError, revision);
  const current = useMemo(() => queryResult.data ? { ...queryResult.data, path: readPath, search } : null, [queryResult.data, readPath, search]);
  if (current) previous.current = current;
  const result = current || previous.current;
  const loading = queryResult.loading;
  const error = queryResult.error ? errorMessage(queryResult.error) : "";
  const firstPage = `/users?${new URLSearchParams({ limit: "25", search, cursor: "", view: "directory" })}`;
  const total = current?.total ?? getAdminQuery<UserPage>(firstPage).data?.total ?? null;

  const people = useMemo(() => {
    const filtered = (result?.users || []).filter(
      (person) =>
        person.email.toLowerCase().startsWith(normalizedQuery) &&
        (status === "All users" || person.status === status) &&
        (role === "All roles" || person.roles.includes(role)),
    );
    return filtered.sort((a, b) => {
      if (sortBy === "name")
        return (descending ? -1 : 1) * a.name.localeCompare(b.name);
      const aCreated = a.createdAt ? Date.parse(a.createdAt) : NaN;
      const bCreated = b.createdAt ? Date.parse(b.createdAt) : NaN;
      if (Number.isNaN(aCreated)) return Number.isNaN(bCreated) ? 0 : 1;
      if (Number.isNaN(bCreated)) return -1;
      return (descending ? -1 : 1) * (aCreated - bCreated);
    });
  }, [result, normalizedQuery, status, role, sortBy, descending]);
  const waiting = loading || queryResult.fetching || normalizedQuery !== search;
  const isCurrentResult = result?.path === readPath;
  const showSearchPreview = waiting && people.length > 0 &&
    (normalizedQuery !== search || result?.search !== search);

  function exportPage() {
            downloadCsv([
              [
                "Name",
                "Email",
                "Roles",
                "Apps signed in to",
                "Country",
                "Status",
                "Joined",
              ],
              ...people.map((person) => [
                person.name,
                person.email,
                person.roles.join(", "),
                (person.apps || [])
                  .map((app) => `${app.name}${app.enabled ? "" : " (revoked)"}`)
                  .join(", "),
                countryLabel(person.country || null),
                person.status,
                person.createdAt || "",
              ]),
            ]);
            notify("Current page exported.");
  }
  function sort(field: "name" | "createdAt") {
    if (sortBy === field) setDescending((value) => !value);
    else { setSortBy(field); setDescending(field === "createdAt"); }
  }
  function nextPage() {
    if (!result?.nextCursor) return;
    setCursors((current) => [...current.slice(0, page + 1), result.nextCursor!]);
    setPage((value) => value + 1);
  }
  const resetFilters = () => { setStatus("All users"); setRole("All roles"); changeQuery(""); };
  const previousPage = () => setPage((value) => value - 1);

  return { resetFilters, exportPage, sort, nextPage, previousPage, queryResult, status, setStatus, role, setRole, sortBy, descending, page, query, changeQuery, submit, result, total, people, waiting, isCurrentResult, showSearchPreview, loading, error };
}
