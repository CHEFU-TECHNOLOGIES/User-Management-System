"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronsUpDown } from "lucide-react";
import { formatDate, initials, type ManagedUser } from "@/lib/admin-api";
import { UserApps } from "./user-apps";
import { UserCountry } from "./user-country";

type UsersTableProps = {
  people: ManagedUser[];
  sortBy: "name" | "createdAt";
  descending: boolean;
  onSort: (field: "name" | "createdAt") => void;
};
export function UsersTable({
  people,
  sortBy,
  descending,
  onSort,
}: UsersTableProps) {
  const router = useRouter();
  return (
    <div className="table-scroll">
      <table className="users-table">
        <thead>
          <tr>
            <th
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
            <th>Roles</th>
            <th>Apps signed in to</th>
            <th>Country</th>
            <th>Status</th>
            <th>Verification</th>
            <th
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
              onClick={(event) => {
                if ((event.target as HTMLElement).closest("a")) return;
                if (window.getSelection()?.toString()) return;
                router.push(`/users/${encodeURIComponent(person.email)}`);
              }}>
              <td>
                <div className="person-cell">
                  <div className="avatar avatar-lavender">
                    {initials(person.name)}
                  </div>
                  <div className="person-copy">
                    <Link prefetch={false} className="user-name-link" href={`/users/${encodeURIComponent(person.email)}`} aria-label={`View ${person.name} account`}>{person.name}</Link>
                    <span>{person.email}</span>
                  </div>
                </div>
              </td>
              <td>
                <span className="role-label">
                  {person.roles.join(", ") || "user"}
                </span>
              </td>
              <td>
                <UserApps apps={person.apps} />
              </td>
              <td>
                <UserCountry country={person.country} />
              </td>
              <td>
                <span
                  className={`status-pill status-${person.status.toLowerCase()}`}
                >
                  <i />
                  {person.status}
                </span>
              </td>
              <td>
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
              <td className="date-cell">{formatDate(person.createdAt)}</td>
            </tr>
          ))}
          {people.length === 0 && (
            <tr>
              <td colSpan={7} className="empty-state">
                No users match this view.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
