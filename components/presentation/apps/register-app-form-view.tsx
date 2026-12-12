import { ActionLoadingSkeleton } from "@/components/presentation/ui/action-loading-skeleton";
import type { useRegisterAppForm } from "@/components/client/apps/use-register-app-form";

export function RegisterAppFormView({ owner, onCancel, busy, error, name, setName, appId, setAppId, suggestId, platform, setPlatform, submit }: ReturnType<typeof useRegisterAppForm>) {
    return (
        <section className="panel app-registration">
            <div className="form-section-heading"><span className="form-step">01</span><div><h2>Register an application</h2><p>Application identity & sign-in configuration</p></div></div>
            <p>Connect a web, mobile, or server app to shared sign-in. All fields are required.</p>
            <form aria-label="Register an application" onSubmit={(event) => void submit(event)}>
                <fieldset disabled={busy} className="app-form-fields">
                    <label className="field-label">
                        Application name
                        <input
                            name="name"
                            value={name}
                            onChange={(event) => setName(event.target.value)}
                            onBlur={(event) => suggestId(event.currentTarget.value)}
                            required
                            maxLength={100}
                            placeholder="My new app"
                        />
                    </label>
                    <label className="field-label">
                        Application ID
                        <input
                            name="appId"
                            value={appId}
                            onChange={(event) => setAppId(event.target.value)}
                            required
                            pattern="[a-z][a-z0-9-]{1,63}"
                            maxLength={64}
                            placeholder="my-new-app"
                        />
                    </label>
                    <label className="field-label">
                        Owner email
                        <input
                            name="owner"
                            type="email"
                            required
                            defaultValue={owner}
                            maxLength={254}
                        />
                    </label>
                    <label className="field-label">
                        App platform
                        <select
                            name="platform"
                            value={platform}
                            onChange={(event) => setPlatform(event.target.value)}
                        >
                            <option value="web">Web app</option>
                            <option value="native">Native app</option>
                        </select>
                    </label>
                    {platform === "web" && (
                        <label className="field-label app-form-wide">
                            Web origins
                            <textarea
                                name="origins"
                                required
                                rows={3}
                                placeholder={
                                    "https://my-new-app.example.com\nhttp://localhost:3000"
                                }
                            />
                            <small>One exact origin per line.</small>
                        </label>
                    )}
                    <label className="field-label app-form-wide">
                        Callback URLs
                        <textarea
                            name="callbacks"
                            rows={3}
                            required
                            placeholder={
                                "https://my-new-app.example.com/auth/callback\nmyapp://auth"
                            }
                        />
                        <small>
                            One exact URL per line. Web callbacks must belong to
                            a registered origin.
                        </small>
                    </label>
                    <label className="app-form-wide">
                        <input type="checkbox" name="activate" defaultChecked />{" "}
                        Activate immediately
                    </label>
                    {error && (
                        <p className="inline-error app-form-wide" role="alert">
                            {error}
                        </p>
                    )}
                    <div className="dialog-actions app-form-wide">
                        <button className="button button-primary" type="submit">
                            {busy ? <ActionLoadingSkeleton label="Registering application" /> : "Register application"}
                        </button>
                        <button
                            className="button button-secondary"
                            type="button"
                            onClick={onCancel}
                        >
                            Cancel
                        </button>
                    </div>
                </fieldset>
            </form>
        </section>
    );
}
