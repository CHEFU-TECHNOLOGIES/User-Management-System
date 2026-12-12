import type { ManagedUser } from "@/lib/admin-api";

import { countryLabel } from "@/lib/user-presentation";

export function UserCountry({ country }: { country?: ManagedUser["country"] }) {
  return (
    <span title={country?.code || undefined}>
      {countryLabel(country || null)}
    </span>
  );
}
