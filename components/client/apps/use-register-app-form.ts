import { adminApi, errorMessage } from "@/lib/admin-api";
import { applicationId } from "@/lib/application-id";
import { splitLines } from "@/lib/apps";
import { useState, type FormEvent } from "react";

export function useRegisterAppForm({
    owner,
    onRegistered,
    onCancel,
    onAccessError,
}: {
    owner: string;
    onRegistered: (secret?: string) => void;
    onCancel: () => void;
    onAccessError: (error: unknown) => void;
}) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [name, setName] = useState("");
    const [appId, setAppId] = useState("");
    const [platform, setPlatform] = useState("web");
    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const body = {
            name: String(data.get("name")).trim(),
            appId: String(data.get("appId")).trim(),
            owner: String(data.get("owner")).trim(),
            clientType: "public",
            origins: platform === "web" ? splitLines(data.get("origins")) : [],
            redirectUris: splitLines(data.get("callbacks")),
            allowedScopes: ["openid", "profile", "email"],
            status: data.has("activate") ? "approved" : "pending",
        };
        setBusy(true);
        setError("");
        try {
            const result = await adminApi<{ clientSecret?: string }>(
                "/apps/register",
                { method: "POST", body: JSON.stringify(body) },
            );
            onRegistered(result.clientSecret);
        } catch (error) {
            onAccessError(error);
            setError(errorMessage(error));
        } finally {
            setBusy(false);
        }
    }
  const suggestId = (value: string) => setAppId(applicationId(value));
  return { owner, onCancel, busy, error, name, setName, appId, setAppId, suggestId, platform, setPlatform, submit };
}
