import { useEffect, useState } from "react";
import { adminApi, errorMessage, type CountryOption } from "@/lib/admin-api";

export function CountryEditor({
    uid,
    onUpdated,
    notify,
}: {
    uid: string;
    onUpdated: () => Promise<void>;
    notify: (message: string) => void;
}) {
    const [countries, setCountries] = useState<CountryOption[]>([]);
    const [countryCode, setCountryCode] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        const controller = new AbortController();
        void adminApi<CountryOption[]>("/countries", { signal: controller.signal })
            .then(setCountries)
            .catch((requestError) => {
                if (!controller.signal.aborted)
                    setError(errorMessage(requestError));
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });
        return () => controller.abort();
    }, []);

    async function save() {
        if (!countryCode || saving) return;
        setSaving(true);
        setError("");
        try {
            await adminApi(`/users/${encodeURIComponent(uid)}`, {
                method: "PATCH",
                body: JSON.stringify({ countryCode }),
            });
            notify("Country updated.");
            await onUpdated();
        } catch (requestError) {
            setError(errorMessage(requestError));
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="country-editor">
            <label htmlFor={`country-${uid}`}>Select country</label>
            <select
                id={`country-${uid}`}
                value={countryCode}
                disabled={loading || saving}
                onChange={(event) => setCountryCode(event.target.value)}
            >
                <option value="">Choose a country</option>
                {countries.map((country) => (
                    <option key={country.code} value={country.code}>
                        {country.name}
                    </option>
                ))}
            </select>
            <button
                type="button"
                className="button button-secondary"
                disabled={!countryCode || loading || saving}
                onClick={() => void save()}
            >
                {saving ? "Saving..." : "Save country"}
            </button>
            {error && <p className="inline-error" role="alert">{error}</p>}
        </div>
    );
}
