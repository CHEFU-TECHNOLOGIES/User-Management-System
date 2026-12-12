import type { CSSProperties } from "react";
import type { ManagedUser } from "./admin-api";

export function detailTime(value: string | null) {
  if (!value || !Number.isFinite(Date.parse(value))) return "Not recorded";
  return new Date(value).toLocaleString("en-ZA", { dateStyle: "medium", timeStyle: "short" });
}

export function countryLabel(country: ManagedUser["country"]) {
  return country
    ? `${country.name}${country.source === "detected" ? " (detected)" : ""}`
    : "Unknown";
}

type AppColorStyle = CSSProperties & { "--app-hue": number };

export function appColorStyle(id: string): AppColorStyle {
  let hue = 0;
  for (const character of id)
    hue = (hue * 31 + character.charCodeAt(0)) % 360;
  return { "--app-hue": hue };
}

