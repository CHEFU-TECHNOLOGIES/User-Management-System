import { useAppsSection } from "./use-apps-section";
import { AppsSectionView } from "@/components/presentation/apps/apps-section-view";

export function AppsSection(props: Parameters<typeof useAppsSection>[0]) {
    return <AppsSectionView {...useAppsSection(props)} />;
}
