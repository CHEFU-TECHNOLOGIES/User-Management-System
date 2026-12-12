import { Check, Fingerprint, Globe2, KeyRound, Mail, ShieldCheck } from "lucide-react";
import { type UserDetail } from "@/lib/admin-api";

import { UserCountry } from "../dashboard/user-country";

import { userProfileModel } from "@/lib/user-profile-model";

export function UserProfile({ user, section = "identity" }: { user: UserDetail; section?: "identity" | "security" }) {
  const { fields, emailVerification, multiFactor, providers } = userProfileModel(user);
  return <>
    {section === "identity" && <section className="panel user-profile-panel">
      <div className="detail-section-title"><Fingerprint size={18} /><h2>Profile & identity</h2></div>
      <dl className="user-profile-fields">{fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        <div><dt>Country</dt><dd><UserCountry country={user.country} /></dd></div>
      </dl>
    </section>}
    {section === "security" && <section className="panel user-security-panel">
      <div className="detail-section-title"><ShieldCheck size={18} /><h2>Security snapshot</h2></div>
      <div className="security-facts">
        <div><Mail size={20} /><span><b>Email verification</b><p>{emailVerification}</p></span>{user.verified && <Check size={16} />}</div>
        <div><KeyRound size={20} /><span><b>Multi-factor authentication</b><p>{multiFactor}</p></span></div>
        <div><Globe2 size={20} /><span><b>Sign-in providers</b><p>{providers}</p></span></div>
      </div>
      <p className="detail-muted">Sign-in factors reflect current account enrollment. App activity and sign-in timestamps are historical records.</p>
    </section>}
  </>;
}
