import type { UserDetail } from "./admin-api";
import { detailTime } from "./user-presentation";

const providerNames: Record<string, string> = {
  password: "Email & password", "google.com": "Google", "apple.com": "Apple",
  "facebook.com": "Facebook", "github.com": "GitHub", "microsoft.com": "Microsoft", phone: "Phone",
};

export function userProfileModel(user: UserDetail) {
  const fields = [
    ["Email address", user.email], ["Account ID", user.uid || "No authentication account"],
    ["Phone number", user.phone || "Not recorded"], ["All roles", user.roles.join(", ") || "user"],
    ["Joined", detailTime(user.createdAt)], ["Profile updated", detailTime(user.updatedAt)],
    ["Last profile sign-in", detailTime(user.lastLoginAt)], ["Last authentication sign-in", detailTime(user.authLastSignInAt)],
    ["Last token refresh", detailTime(user.lastRefreshAt)], ["Sessions valid after", detailTime(user.sessionsValidAfter)],
  ];

  return {
    fields,
    emailVerification: !user.uid ? "Unavailable" : user.verified ? "Verified email address" : "Email verification pending",
    multiFactor: user.mfaEnrolled === null ? "Unavailable" : user.mfaEnrolled ? "Multi-factor authentication enrolled" : "No additional sign-in factors enrolled",
    providers: user.providers.length ? user.providers.map((provider) => providerNames[provider] || provider).join(", ") : "No providers recorded",
  };
}
