import { useEffect } from "react";
import { useReportWebVitals } from "next/web-vitals";
import { getPerformanceDiagnostics, measurePerformance } from "@/lib/performance-diagnostics";
import { adminCacheDiagnostics } from "@/lib/admin-api";

const report = (metric: { name: string; value: number }) => measurePerformance(`web.${metric.name}`, metric.value);

export function usePerformanceMonitor() {
    useReportWebVitals(report);
    useEffect(() => {
        // Read-only, numeric, local diagnostics. No telemetry uploads or PII.
        Object.defineProperty(window, "chefuPerformance", {
            configurable: true, value: () => ({ ...getPerformanceDiagnostics(), cache: adminCacheDiagnostics() }),
        });
        return () => { Reflect.deleteProperty(window, "chefuPerformance"); };
    }, []);
}
