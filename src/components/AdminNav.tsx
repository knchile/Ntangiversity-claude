import Link from "next/link";

const links = [
  ["/admin", "Overview"],
  ["/admin/courses", "Approvals"],
  ["/admin/instructor-applications", "Instructor apps"],
  ["/admin/chats", "Chats"],
  ["/admin/leads", "Leads"],
  ["/admin/users", "Users"],
  ["/admin/spam-cleanup", "Spam cleanup"],
  ["/admin/payments", "Payments"],
  ["/admin/payouts", "Payouts"],
  ["/admin/analytics", "Analytics"],
  ["/admin/marketing", "Marketing"],
  ["/admin/events", "Events"],
  ["/admin/settings", "Settings"],
] as const;

export function AdminNav() {
  return (
    <nav className="border-b border-[var(--line-strong)] bg-[var(--paper-raised)] overflow-x-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 flex gap-1 py-2">
        {links.map(([href, label]) => (
          <Link
            key={href}
            href={href}
            className="text-sm font-mono px-3 py-1.5 rounded whitespace-nowrap hover:bg-[var(--paper-sunk)]"
          >
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
