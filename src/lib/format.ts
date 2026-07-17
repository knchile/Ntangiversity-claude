export function formatZmw(amount: number): string {
  return `ZMW ${amount.toLocaleString("en-ZM", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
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
