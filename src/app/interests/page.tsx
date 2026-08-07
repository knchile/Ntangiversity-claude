import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { saveInterestsAction } from "@/actions/auth";
import { CATEGORY_LABELS } from "@/lib/format";
import { SignupConversionPixel } from "@/components/SignupConversionPixel";

export default async function InterestsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div className="max-w-lg mx-auto px-4 py-12 sm:py-16">
      <Suspense fallback={null}>
        <SignupConversionPixel />
      </Suspense>
      <h1 className="font-display font-bold text-3xl mb-2">What do you want to learn?</h1>
      <p className="text-[var(--ink-soft)] mb-8">Pick as many as you like — we'll use this to recommend your first course.</p>

      <form action={saveInterestsAction} className="space-y-3">
        {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
          <label
            key={value}
            className="flex items-center gap-3 border border-[var(--line-strong)] rounded px-4 py-3 bg-[var(--paper-raised)] cursor-pointer hover:bg-[var(--paper-sunk)]"
          >
            <input type="checkbox" name="interests" value={value} className="w-4 h-4" />
            <span className="font-medium">{label}</span>
          </label>
        ))}
        <button
          type="submit"
          className="w-full mt-4 bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-4 py-2.5"
        >
          Continue to my dashboard
        </button>
      </form>
    </div>
  );
}
