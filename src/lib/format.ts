export function formatZmw(amount: number): string {
  return `ZMW ${amount.toLocaleString("en-ZM", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

// Fixed locale + timezone (Zambia) for every displayed date/time — never
// `undefined`/browser-default. Server-rendered pages hydrate now that the
// root layout includes a client component (ChatWidget), so any date
// formatting that varies by locale or timezone between server and browser
// becomes a hydration mismatch. These helpers keep server and client output
// byte-identical regardless of who's viewing.
const DISPLAY_LOCALE = "en-GB";
const DISPLAY_TIMEZONE = "Africa/Lusaka";

export function formatDate(date: Date): string {
  return date.toLocaleDateString(DISPLAY_LOCALE, {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: DISPLAY_TIMEZONE,
  });
}

export function formatDateShort(date: Date): string {
  return date.toLocaleDateString(DISPLAY_LOCALE, { timeZone: DISPLAY_TIMEZONE });
}

export function formatDateTime(date: Date): string {
  return date.toLocaleString(DISPLAY_LOCALE, { dateStyle: "medium", timeStyle: "short", timeZone: DISPLAY_TIMEZONE });
}

export function formatTime(date: Date): string {
  return date.toLocaleTimeString(DISPLAY_LOCALE, { timeStyle: "short", timeZone: DISPLAY_TIMEZONE });
}

export function formatDuration(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export const CATEGORY_LABELS: Record<string, string> = {
  ai_skills: "AI Skills",
  digital_skills: "Digital Skills",
  entrepreneurship: "Entrepreneurship",
  technology: "Technology",
  income_generation: "Income Generation",
};

export const LEVEL_LABELS: Record<string, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

export const ENROLLMENT_SOURCE_LABEL: Record<string, string> = {
  purchase: "Purchased",
  subscription: "Included with Pro",
  bundle: "Bundle",
  free: "Free",
  admin_grant: "Granted",
};
