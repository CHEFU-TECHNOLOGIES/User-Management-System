export function UserStatusBadge({ status }: { status: string }) {
    return <span className={`status-pill status-${status.toLowerCase()}`}>
        <i aria-hidden="true" />{status}
    </span>;
}
