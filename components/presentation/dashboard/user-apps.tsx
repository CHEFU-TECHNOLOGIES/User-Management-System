import { type ManagedUser } from "@/lib/admin-api";
import { formatDate } from "@/lib/format";

import { appColorStyle } from "@/lib/user-presentation";

export function UserApps({
  apps = [],
  detailed = false,
}: {
  apps?: Array<Pick<ManagedUser["apps"][number], "id" | "name" | "enabled"> & Partial<Pick<ManagedUser["apps"][number], "firstSeenAt" | "lastSeenAt">>>;
  detailed?: boolean;
}) {
  if (!apps.length)
    return <span className="metric-note">No apps recorded</span>;
  if (!detailed) {
    const firstApp = apps[0];
    return (
      <div
        className="user-app-badges"
        title={apps
          .map(
            (app) =>
              `${app.name}${app.enabled ? "" : " (access revoked)"}`,
          )
          .join(", ")}
      >
        <span
            className={`user-app-badge ${firstApp.enabled ? "" : "app-revoked"}`}
            style={appColorStyle(firstApp.id)}
        >
          {firstApp.name}
          {!firstApp.enabled && <span> (revoked)</span>}
        </span>
        {apps.length > 1 && (
          <span className="user-app-count">+{apps.length - 1}</span>
        )}
      </div>
    );
  }
  return (
    <ul className="user-app-details">
      {apps.map((app) => (
        <li key={app.id} style={appColorStyle(app.id)}>
          <div>
            <b>{app.name}</b>
            <span className={app.enabled ? "verified" : "unverified"}>
              {app.enabled ? "Connected" : "Access revoked"}
            </span>
          </div>
          <p>First activity: {formatDate(app.firstSeenAt || null)}</p>
          <p>Last activity: {formatDate(app.lastSeenAt || null)}</p>
        </li>
      ))}
    </ul>
  );
}
