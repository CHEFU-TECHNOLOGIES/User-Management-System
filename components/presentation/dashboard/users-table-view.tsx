import { UserAvatar } from "../users/user-avatar";
import { UserStatusBadge } from "../users/user-status-badge";
import { RoleBadges } from "../users/role-badges";
import { EmptyState } from "../ui/empty-state";
import { SearchX } from "lucide-react";
import Link from "next/link";
import { Check, ChevronsUpDown } from "lucide-react";
import { type DirectoryUser } from "@/lib/admin-api";
import { formatDate, initials } from "@/lib/format";
import { UserApps } from "./user-apps";
import { UserCountry } from "./user-country";

export type UsersTableProps = {
  people: DirectoryUser[];
  sortBy: "name" | "createdAt";
  descending: boolean;
  onSort: (field: "name" | "createdAt") => void;
};
export function UsersTableView({
  people,
  sortBy,
  descending,
  onSort,
  prefetch,
  onRowClick,
}: UsersTableProps & {
  prefetch: (email: string) => void;
  onRowClick: (event: import("react").MouseEvent<HTMLTableRowElement>, email: string) => void;
}) {
  return (
    <div className="table-scroll" role="region" tabIndex={0} aria-label="Accounts table">
      <table className="users-table">
        <caption className="sr-only">Accounts on this page. Open a name for account details and actions.</caption>
        <thead>
          <tr>
            <th scope="col"
              aria-sort={
                sortBy === "name"
                  ? descending
                    ? "descending"
                    : "ascending"
                  : "none"
              }
            >
              <button onClick={() => onSort("name")}>
                Name <ChevronsUpDown size={13} />
              </button>
            </th>
            <th scope="col">Roles</th>
            <th scope="col">Apps signed in to</th>
            <th scope="col">Country</th>
            <th scope="col">Status</th>
            <th scope="col">Verification</th>
            <th scope="col"
              aria-sort={
                sortBy === "createdAt"
                  ? descending
                    ? "descending"
                    : "ascending"
                  : "none"
              }
            >
              <button onClick={() => onSort("createdAt")}>
                Joined <ChevronsUpDown size={13} />
              </button>
            </th>
          </tr>
        </thead>
        <tbody>
          {people.map((person) => (
            <tr key={person.email} className="user-clickable-row"
              onClick={(event) => onRowClick(event, person.email)}
              onPointerEnter={() => prefetch(person.email)}
              onFocus={() => prefetch(person.email)}>
              <td>
                <div className="person-cell">
                  <UserAvatar name={person.name} />
                  <div className="person-copy">
                    <Link prefetch={false} className="user-name-link" href={`/users/${encodeURIComponent(person.email)}`} aria-label={`View ${person.name} account`}>{person.name}</Link>
                    <span>{person.email}</span>
                  </div>
                </div>
              </td>
              <td data-label="Role">
                <RoleBadges roles={person.roles} />
              </td>
              <td data-label="Applications">
                <UserApps apps={person.apps} />
              </td>
              <td data-label="Country">
                <UserCountry country={person.country} />
              </td>
              <td data-label="Account status">
                <UserStatusBadge status={person.status} />
              </td>
              <td data-label="Email verification">
                {person.verified ? (
                  <span className="verified">
                    <Check size={13} />
                    Verified
                  </span>
                ) : (
                  <span className="unverified">
                    <span />
                    Unverified
                  </span>
                )}
              </td>
              <td data-label="Joined" className="date-cell">{formatDate(person.createdAt)}</td>
            </tr>
          ))}
          {people.length === 0 && (
            <tr>
              <td colSpan={7} className="empty-state">
                <EmptyState icon={SearchX} title="No accounts match" description="Try another email prefix or reset the filters. Filters apply to this page." />
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
