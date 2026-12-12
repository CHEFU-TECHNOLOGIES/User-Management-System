export function RoleBadges({ roles }: { roles: string[] }) {
    return <span className="role-badges">{(roles.length ? roles : ["user"]).map((role) =>
        <span key={role} className={`role-badge ${role.toLowerCase() === "admin" ? "role-badge-admin" : ""}`}>{role}</span>
    )}</span>;
}
