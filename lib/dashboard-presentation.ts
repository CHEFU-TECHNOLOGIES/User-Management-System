import type { Summary } from "./admin-api";

export function growthChartModel(summary: Summary | null) {
  const points = summary?.growth || [];
  const max = Math.max(1, ...points.map((point) => point.count));
  const path = points
    .map(
      (point, index) =>
        `${index === 0 ? "M" : "L"} ${(index * 720) / Math.max(1, points.length - 1)} ${172 - (point.count / max) * 156}`,
    )
    .join(" ");
  return { points, max, path };
}

export function dashboardMetrics(summary: Summary | null) {
    return [
        {
            label: "Total accounts",
            value: summary?.total,
            note: "Central account profiles",
        },
        {
            label: "Recently active",
            value: summary?.active,
            note: "Signed in during the last 30 days",
        },
        {
            label: "New accounts",
            value: summary?.newUsers,
            note: "Created during the last 30 days",
        },
        {
            label: "Administrators",
            value: summary?.admins,
            note: "Accounts with the admin role",
        },
    ];
}
