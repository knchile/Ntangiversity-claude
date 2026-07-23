import { prisma } from "@/lib/db";
import { isEmailConfigured } from "@/lib/email";
import { sendAnnouncementAction } from "@/actions/admin";

export default async function AdminMarketingPage({
  searchParams,
}: {
  searchParams: { sent?: string; failed?: string; error?: string };
}) {
  const [studentCount, instructorCount, activeCount] = await Promise.all([
    prisma.user.count({ where: { role: "student", status: "active" } }),
    prisma.user.count({ where: { role: "instructor", status: "active" } }),
    prisma.user.count({ where: { status: "active", role: { not: "admin" } } }),
  ]);

  const emailConfigured = isEmailConfigured();

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <h1 className="font-display font-bold text-3xl">Marketing</h1>
      <p className="text-[var(--ink-soft)] max-w-prose">
        Send a one-off email to your students or instructors — a new course announcement, an update, or anything
        else. Sent via the same Brevo connection used for account emails.
      </p>

      {!emailConfigured && (
        <div className="border-l-2 border-[var(--crit)] bg-[var(--copper-soft)] px-4 py-3 text-sm">
          Email isn't configured yet — set <code className="font-mono">BREVO_API_KEY</code> and{" "}
          <code className="font-mono">BREVO_SENDER_EMAIL</code> in your hosting provider's environment variables
          first.
        </div>
      )}
      {searchParams.error && (
        <div className="border-l-2 border-[var(--crit)] bg-[var(--copper-soft)] px-4 py-3 text-sm">
          {searchParams.error}
        </div>
      )}
      {searchParams.sent !== undefined && (
        <div className="border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm">
          Sent to {searchParams.sent} recipient{searchParams.sent === "1" ? "" : "s"}
          {Number(searchParams.failed) > 0 ? ` — ${searchParams.failed} failed to send` : ""}.
        </div>
      )}

      <form action={sendAnnouncementAction} className="space-y-4 border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-5">
        <fieldset>
          <legend className="text-sm font-medium mb-2">Send to</legend>
          <div className="space-y-2">
            <label className="flex items-center gap-3 border border-[var(--line-strong)] rounded px-4 py-2.5 cursor-pointer has-[:checked]:border-[var(--copper)] has-[:checked]:bg-[var(--copper-soft)]">
              <input type="radio" name="audience" value="students" defaultChecked className="w-4 h-4" />
              <span>Students <span className="text-[var(--slate)] font-mono text-xs">({studentCount})</span></span>
            </label>
            <label className="flex items-center gap-3 border border-[var(--line-strong)] rounded px-4 py-2.5 cursor-pointer has-[:checked]:border-[var(--copper)] has-[:checked]:bg-[var(--copper-soft)]">
              <input type="radio" name="audience" value="instructors" className="w-4 h-4" />
              <span>Instructors <span className="text-[var(--slate)] font-mono text-xs">({instructorCount})</span></span>
            </label>
            <label className="flex items-center gap-3 border border-[var(--line-strong)] rounded px-4 py-2.5 cursor-pointer has-[:checked]:border-[var(--copper)] has-[:checked]:bg-[var(--copper-soft)]">
              <input type="radio" name="audience" value="all" className="w-4 h-4" />
              <span>Everyone <span className="text-[var(--slate)] font-mono text-xs">({activeCount})</span></span>
            </label>
          </div>
        </fieldset>

        <div>
          <label className="block text-sm font-medium mb-1">Subject</label>
          <input
            name="subject"
            required
            className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2"
            placeholder="A new course just launched"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Message</label>
          <textarea
            name="message"
            required
            rows={8}
            className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2"
            placeholder="Write your update here. Leave a blank line between paragraphs."
          />
        </div>

        <button
          type="submit"
          disabled={!emailConfigured}
          className="bg-[var(--copper)] hover:bg-[var(--copper-strong)] disabled:opacity-50 text-white font-semibold rounded px-5 py-2.5 text-sm"
        >
          Send email
        </button>
      </form>
    </div>
  );
}
