import "server-only";
import { managedRoles, roleDescriptions } from "@/lib/user-management-options";
import { RoleBadges } from "@/components/presentation/users/role-badges";

export function RoleReference() {
    return (
        <section
            className="panel role-reference"
            aria-labelledby="role-reference-title"
        >
            <h2 id="role-reference-title">Understand account roles</h2>
            <p>
                Only administrators can access this console. Other product roles
                are preserved when you change an account role.
            </p>
            <dl className="role-reference-grid">
                {managedRoles.map((role) => (
                    <div key={role}>
                        <dt>
                            <RoleBadges roles={[role]} />
                        </dt>
                        <dd>{roleDescriptions[role]}</dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}
