import { measurePerformance } from "./lib/performance-diagnostics";

performance.mark("chefu-app-start");
export function onRouterTransitionStart() {
    performance.clearMarks("chefu-route-start");
    performance.mark("chefu-route-start");
    measurePerformance("navigation.starts", 0);
}
