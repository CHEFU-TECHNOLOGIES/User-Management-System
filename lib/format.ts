export const formatNumber = (value: number) =>
  new Intl.NumberFormat("en-ZA").format(value);
export function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}
export function formatDate(value: string | null) {
  return value
    ? new Date(value).toLocaleDateString("en-ZA", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "Unknown";
}
