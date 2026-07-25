import type { Metadata } from "next";
import { submitCorporateInquiryAction } from "@/actions/leads";

export const metadata: Metadata = {
  title: "Ntangiversity for Business | AI & Digital Skills Training",
  description:
    "Team training, executive AI workshops, and custom curriculum for businesses, NGOs, and government institutions in Zambia and across Africa.",
};

const PACKAGES = [
  {
    name: "Team Seats",
    body: "Bulk access to the full course catalog for your staff, with a manager view of who's enrolled and who's completed.",
  },
  {
    name: "Executive AI Workshops",
    body: "A focused, half-day or full-day session for leadership on using AI tools to make faster, better decisions.",
  },
  {
    name: "Custom Curriculum",
    body: "Courses built around your organization's actual workflows and tools, taught by practitioners.",
  },
  {
    name: "On-Site or Virtual Delivery",
    body: "In person at your offices, or live online — whichever fits your team's schedule and locations.",
  },
];

export default function BusinessPage({ searchParams }: { searchParams: { submitted?: string; error?: string } }) {
  return (
    <div>
      <section className="border-b border-[var(--line)] bg-[var(--deep)] text-[#F5EFE6]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <div className="text-xs font-display font-semibold uppercase tracking-[0.18em] text-[var(--copper)] mb-4">
            Ntangiversity for Business
          </div>
          <h1 className="font-display font-bold text-3xl sm:text-5xl leading-tight max-w-2xl text-balance">
            Give your team AI skills that show up in the work, not just a certificate.
          </h1>
          <p className="mt-5 text-lg text-[#D8CFC3] max-w-2xl">
            We train staff, executives, and government teams to use AI and digital tools in their actual jobs —
            invoiced, not mobile-money, and built around your organization's needs.
          </p>
          <a
            href="#inquire"
            className="inline-block mt-8 bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-[var(--deep)] font-display font-bold rounded px-6 py-3.5"
          >
            Talk to us about your team
          </a>
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
        <h2 className="font-display font-bold text-2xl mb-2">Built for how organizations actually buy training</h2>
        <p className="text-[var(--ink-soft)] mb-8 max-w-prose">
          Whichever of these fits — or a mix — we'll scope it with you directly, not through a generic package
          page.
        </p>
        <div className="grid sm:grid-cols-2 gap-5">
          {PACKAGES.map((p) => (
            <div key={p.name} className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-5">
              <div className="font-display font-bold text-lg mb-1.5">{p.name}</div>
              <p className="text-sm text-[var(--ink-soft)]">{p.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-[var(--line)] bg-[var(--paper-raised)]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
          <h2 className="font-display font-bold text-2xl mb-4">For government and NGO teams</h2>
          <p className="text-[var(--ink-soft)] max-w-prose">
            We work with formal procurement — quotes, invoicing, and data-handling terms your organization can
            actually sign off on, not just mobile money checkout. Certification of course completion is included
            for every participant, useful for grant reporting and staff development records.
          </p>
        </div>
      </section>

      <section id="inquire" className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <h2 className="font-display font-bold text-2xl mb-2">Tell us about your team</h2>
        <p className="text-[var(--ink-soft)] mb-8">
          We'll get back to you within one business day to scope what makes sense.
        </p>

        {searchParams.submitted && (
          <div className="mb-6 border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm">
            Thanks — we've received your inquiry and will be in touch shortly.
          </div>
        )}
        {searchParams.error && (
          <div className="mb-6 border-l-2 border-[var(--crit)] bg-[var(--copper-soft)] px-4 py-3 text-sm">
            Please fill in your name, organization, and a valid email address.
          </div>
        )}

        <form action={submitCorporateInquiryAction} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Your name</label>
              <input
                name="fullName"
                required
                className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Organization</label>
              <input
                name="organization"
                required
                className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2"
              />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Work email</label>
              <input
                name="email"
                type="email"
                required
                className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Phone (optional)</label>
              <input
                name="phone"
                type="tel"
                className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">What are you looking for?</label>
            <textarea
              name="message"
              rows={4}
              placeholder="Team size, topics you care about, timeline — whatever you have."
              className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2"
            />
          </div>
          <button
            type="submit"
            className="w-full bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-4 py-3"
          >
            Send inquiry
          </button>
        </form>
      </section>
    </div>
  );
}
