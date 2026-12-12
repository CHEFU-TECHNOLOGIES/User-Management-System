import { Users, Activity, UserPlus, ShieldCheck } from "lucide-react";
const metricIcons = [Users, Activity, UserPlus, ShieldCheck];
import { dashboardMetrics } from "@/lib/dashboard-presentation";
import { type Summary } from "@/lib/admin-api";
import { formatNumber } from "@/lib/format";

import { DashboardMetricsSkeleton } from "./dashboard-metrics-skeleton";

export function DashboardMetrics({ summary, loading = false }: { summary: Summary | null; loading?: boolean }) {
    if (loading) return <DashboardMetricsSkeleton />;
    const metrics = dashboardMetrics(summary);
    return (
        <section className="metrics-grid" aria-label="User statistics">
            {metrics.map(({ label, value, note }, index) => (
                <article className="metric-card" key={label}>
                    <div className="metric-top"><p className="metric-label">{label}</p><MetricIcon index={index} /></div>
                    <div className="metric-bottom">
                        <strong>
                            {value === undefined ? "—" : formatNumber(value)}
                        </strong>
                    </div>
                    <p className="metric-note">{note}</p>
                </article>
            ))}
        </section>
    );
}

function MetricIcon({ index }: { index: number }) { const Icon = metricIcons[index]; return <Icon size={17} className="metric-icon" aria-hidden="true" />; }
