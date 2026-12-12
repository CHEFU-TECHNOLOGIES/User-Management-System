import type { AdminAccount } from "./admin-api";

// Memory only: populated by a successful session response, never localStorage.
// Navigation can reuse the verified identity without flashing the sign-in gate.
let account: AdminAccount | null = null;
const listeners = new Set<() => void>();

export const getAdminSession = () => account;
export const getServerAdminSession = () => null;

export function setAdminSession(value: AdminAccount | null) {
    if (account === value) return;
    account = value;
    for (const listener of listeners) listener();
}

export function subscribeAdminSession(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}
