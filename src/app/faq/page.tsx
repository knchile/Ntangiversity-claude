import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "FAQ | Ntangiversity",
  description:
    "Answers about certificates, payment, refunds, data usage, corporate training, and how Ntangiversity Pro and referrals work.",
};

const FAQS: { question: string; answer: React.ReactNode }[] = [
  {
    question: "Is the certificate recognized by employers?",
    answer: (
      <>
        Every certificate has a unique number and a public verification page — anyone can confirm it's real at{" "}
        <span className="font-mono">ntangiversity.com/verify/[certificate number]</span> without needing an
        account. It shows your name, the course, the completion date, and your final score. We can't guarantee how
        any individual employer weighs it, but it's a real, checkable credential, not a printable image anyone
        could fake.
      </>
    ),
  },
  {
    question: "What if I don't finish a course, or fall behind?",
    answer:
      "There's no deadline on self-paced courses — your progress is saved automatically and you can pick up exactly where you left off, on any device, whenever you have time.",
  },
  {
    question: "Can I get a refund?",
    answer:
      "If a course isn't what you expected, contact us within 7 days of enrolling and before completing more than 20% of it, and we'll refund the payment in full to the same mobile money number you paid from. Message us on WhatsApp or through the chat button on this site to request one.",
  },
  {
    question: "How do I pay?",
    answer: "MTN Mobile Money, Airtel Money, or Zamtel Money — no card or bank account required.",
  },
  {
    question: "Do I need a lot of mobile data to take a course?",
    answer:
      "No. Lessons are lightweight by default, text lessons can be downloaded for offline reading, and every video lesson has a Data Saver toggle that switches to audio-only playback.",
  },
  {
    question: "How does Ntangiversity Pro work?",
    answer: (
      <>
        Pro is a flat monthly subscription that unlocks every Pro-included course at once, instead of paying per
        course. You can cancel anytime from your dashboard — see <Link href="/pro">Ntangiversity Pro</Link> for
        what's included.
      </>
    ),
  },
  {
    question: "How does the referral program work?",
    answer:
      "Every account gets a personal referral link, shown on your dashboard. When someone you refer completes their first paid course or subscription, you automatically earn a free month of Ntangiversity Pro — no code to redeem, it's applied for you.",
  },
  {
    question: "Can my company or organization pay for staff training?",
    answer: (
      <>
        Yes — we work with businesses, NGOs, and government institutions on team and custom training. See{" "}
        <Link href="/business">Ntangiversity for Business</Link> or WhatsApp us directly.
      </>
    ),
  },
  {
    question: "Can I become an instructor?",
    answer: (
      <>
        If you have real, practical expertise in AI, digital skills, or entrepreneurship, apply at{" "}
        <Link href="/instructor/apply">Become an Instructor</Link>. Every application is reviewed before you get
        studio access.
      </>
    ),
  },
];

export default function FaqPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <h1 className="font-display font-bold text-3xl sm:text-4xl mb-2">Frequently asked questions</h1>
      <p className="text-[var(--ink-soft)] mb-10">
        Can't find what you're looking for? Message us on the chat button in the corner of this page, or on{" "}
        <a href="https://wa.me/260964490577" className="text-[var(--copper-strong)] font-semibold">
          WhatsApp
        </a>
        .
      </p>
      <div className="space-y-1">
        {FAQS.map((f) => (
          <details key={f.question} className="border-b border-[var(--line)] py-4 group">
            <summary className="cursor-pointer font-display font-semibold flex items-center justify-between gap-4 list-none">
              {f.question}
              <span className="text-[var(--copper)] font-mono group-open:rotate-45 transition-transform shrink-0">+</span>
            </summary>
            <p className="text-sm text-[var(--ink-soft)] mt-3 leading-relaxed">{f.answer}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
