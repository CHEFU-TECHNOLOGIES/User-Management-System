"use client";

import { Check, Fingerprint, Globe2, KeyRound, Mail, ShieldCheck } from "lucide-react";
import { type UserDetail } from "@/lib/admin-api";
import { UserCountry } from "../dashboard/user-country";

export function detailTime(value: string | null) {
  if (!value || !Number.isFinite(Date.parse(value))) return "Not recorded";
  return new Date(value).toLocaleString("en-ZA", { dateStyle: "medium", timeStyle: "short" });
}

export function UserProfile({ user }: { user: UserDetail }) {
  const fields = [
    ["Email address", user.email], ["Account ID", user.uid || "No authentication account"],
    ["Phone number", user.phone || "Not recorded"], ["All roles", user.roles.join(", ") || "user"],
    ["Joined", detailTime(user.createdAt)], ["Profile updated", detailTime(user.updatedAt)],
    ["Last profile sign-in", detailTime(user.lastLoginAt)], ["Last authentication sign-in", detailTime(user.authLastSignInAt)],
    ["Last token refresh", detailTime(user.lastRefreshAt)], ["Sessions valid after", detailTime(user.sessionsValidAfter)],
  ];
  return <>
    <section className="panel user-profile-panel">
      <div className="detail-section-title"><Fingerprint size={18} /><h2>Profile & identity</h2></div>
      <dl className="user-profile-fields">{fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        <div><dt>Country</dt><dd><UserCountry country={user.country} /></dd></div>
      </dl>
    </section>
    <section className="panel user-security-panel">
      <div className="detail-section-title"><ShieldCheck size={18} /><h2>Security snapshot</h2></div>
      <div className="security-facts">
        <div><Mail size={20} /><span><b>Email verification</b><p>{!user.uid ? "Unavailable" : user.verified ? "Verified email address" : "Email verification pending"}</p></span>{user.verified && <Check size={16} />}</div>
        <div><KeyRound size={20} /><span><b>Multi-factor authentication</b><p>{user.mfaEnrolled === null ? "Unavailable" : user.mfaEnrolled ? "Multi-factor authentication enrolled" : "No additional sign-in factors enrolled"}</p></span></div>
        <div><Globe2 size={20} /><span><b>Sign-in providers</b><p>{user.providers.length ? user.providers.map((provider) => ({ password: "Email & password", "google.com": "Google", "apple.com": "Apple", "facebook.com": "Facebook", "github.com": "GitHub", "microsoft.com": "Microsoft", phone: "Phone" } as Record<string, string>)[provider] || provider).join(", ") : "No providers recorded"}</p></span></div>
      </div>
      <p className="detail-muted">Sign-in factors reflect current account enrollment. App activity and sign-in timestamps are historical records.</p>
    </section>
  </>;
}
