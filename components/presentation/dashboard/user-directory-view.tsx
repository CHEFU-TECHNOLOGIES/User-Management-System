import { ChevronLeft, ChevronRight, Download, Search } from "lucide-react";
import { formatNumber } from "@/lib/format";
import { UserSearchSkeleton } from "@/components/presentation/dashboard/user-search-skeleton";
import "@/components/presentation/dashboard/user-search.css";
import { UsersTableSkeleton } from "@/components/presentation/dashboard/users-table-skeleton";
import { UsersTable } from "@/components/client/dashboard/users-table";
import type { useUserDirectory } from "@/components/client/dashboard/use-user-directory";

export function UserDirectoryView({ resetFilters, exportPage, sort, nextPage, previousPage, queryResult, status, setStatus, role, setRole, sortBy, descending, page, query, changeQuery, submit, result, total, people, waiting, isCurrentResult, showSearchPreview, loading, error }: ReturnType<typeof useUserDirectory>) {
  return (
    <section className="panel directory-card" aria-busy={waiting}>
      <div className="directory-heading">
        <div>
          <div className="title-with-badge">
            <h2>Accounts</h2>
            {total !== null && (
              <span className="total-badge">{formatNumber(total)}</span>
            )}
          </div>
          <p>
            Find an account by email. Open any user to view details or manage access.
          </p>
        </div>
        <button
          className="button button-secondary export-button"
          disabled={waiting || !people.length}
          onClick={exportPage}
        >
          <Download size={15} />
          Export page
        </button>
      </div>
      <div className="table-toolbar">
        <label className="table-search">
          <Search size={16} />
          <input
            type="search"
            aria-label="Search users by email prefix"
            aria-describedby="directory-search-help"
            placeholder="Search by email…"
            value={query}
            onChange={(event) => changeQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                event.preventDefault();
                submit();
              }
            }}
          />
        </label>
        <div className="toolbar-right">
          {waiting && result && <UserSearchSkeleton />}
          <label className="filter-field"><span>Status on this page</span><select
            className="select-button"
            aria-label="Filter status on this page"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            {["All users", "Active", "Pending", "Suspended", "Unavailable", "Deleted"].map(
              (value) => (
                <option key={value}>{value}</option>
              ),
            )}
          </select></label>
          <label className="filter-field"><span>Role on this page</span><select
            className="select-button"
            aria-label="Filter role on this page"
            value={role}
            onChange={(event) => setRole(event.target.value)}
          >
            {["All roles", "admin", "user", "moderator", "support"].map(
              (value) => (
                <option key={value}>{value}</option>
              ),
            )}
          </select></label>
        </div>
      </div>
      {(query || status !== "All users" || role !== "All roles") && <div className="active-filter-row"><span>Filtered view</span><button onClick={resetFilters}>Clear search & filters</button></div>}
      <p className="table-help" id="directory-search-help">Email-prefix search covers all profiles. Filters and sorting apply to the current page.</p>
      <div className="mobile-sort"><span>Sort this page</span>
        <button aria-pressed={sortBy === "name"} onClick={() => sort("name")}>Name {sortBy === "name" ? descending ? "Z-A" : "A-Z" : ""}</button>
        <button aria-pressed={sortBy === "createdAt"} onClick={() => sort("createdAt")}>Joined {sortBy === "createdAt" ? descending ? "newest" : "oldest" : ""}</button>
      </div>
      {error && (
        <div className="inline-error" role="alert">
          {error}{" "}
          <button
            onClick={queryResult.refetch}
            disabled={waiting}
          >
            Retry
          </button>
        </div>
      )}
      {loading && !showSearchPreview ? (
        <UsersTableSkeleton />
      ) : !error || result ? (
        <UsersTable
          people={people}
          sortBy={sortBy}
          descending={descending}
          onSort={sort}
        />
      ) : null}
      <div className="table-footer">
        <span>
          Page {page + 1} · {people.length} shown ·{" "}
          {total !== null
            ? `${formatNumber(total)} matching profiles`
            : result?.nextCursor
              ? "More profiles available"
              : result
                ? "End of results"
                : "—"}
        </span>
        <div className="pagination">
          <button
            className="page-button"
            disabled={waiting || page === 0}
            onClick={previousPage}
          >
            <ChevronLeft size={15} />
            Previous
          </button>
          <button
            className="page-button"
            disabled={waiting || !isCurrentResult || !result?.nextCursor}
            onClick={nextPage}
          >
            Next
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </section>
  );
}
