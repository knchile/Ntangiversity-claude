import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { applyInstructorAction } from "@/actions/instructor";

export default async function ApplyInstructorPage({ searchParams }: { searchParams: { submitted?: string } }) {
  const user = await getCurrentUser();
  if (user?.role === "instructor" || user?.role === "admin") redirect("/instructor");

  return (
    <div className="max-w-lg mx-auto px-4 py-12 sm:py-16">
      <h1 className="font-display font-bold text-3xl mb-2">Apply to become an instructor</h1>
      <p className="text-[var(--ink-soft)] mb-8">
        Tell us what you'd teach. Every application is reviewed by the Ntangiversity team before you get studio
        access.
      </p>

      {searchParams.submitted && (
        <div className="mb-6 border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm">
          Application received — we'll be in touch once it's reviewed.
        </div>
      )}

      {!user ? (
        <p className="text-sm">
          <a href="/signup" className="text-[var(--copper-strong)] font-semibold">
            Create a free account
          </a>{" "}
          first, then come back to apply.
        </p>
      ) : (
        <form action={applyInstructorAction} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Area of expertise</label>
            <input
              name="areaOfExpertise"
              required
              placeholder="e.g. Graphic design, bookkeeping, AI tools"
              className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Short bio</label>
            <textarea
              name="bio"
              required
              rows={3}
              className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">A sample lesson idea</label>
            <textarea
              name="sampleLessonIdea"
              required
              rows={3}
              placeholder="What's one lesson you'd teach in your first course?"
              className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2"
            />
          </div>
          <button className="w-full bg-[var(--pine)] hover:opacity-90 text-white font-semibold rounded px-4 py-2.5">
            Submit application
          </button>
        </form>
      )}
    </div>
  );
}
