import type { ReactNode } from "react";

export type AdminWorkspaceProps = {
    userEmail?: string;
    slots: {
        sessionLoading: ReactNode;
        roleNotice: ReactNode;
        settingsDescription: ReactNode;
        copyright: ReactNode;
    };
};
