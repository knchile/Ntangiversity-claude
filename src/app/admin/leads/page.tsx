import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { AutoRefresh } from "@/components/AutoRefresh";

export const dynamic = "force-dynamic";

const TYPE_LABEL: Record<string, string> = {
  newsletter: "Newsletter",
  corporate_inquiry: "Corporate inquiry",
};

export default async function AdminLeadsPage() {
  const leads = await prisma.lead.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  const corporateCount = leads.filter((l) => l.type === "corporate_inquiry").length;
  const newsletterCount = leads.filter((l) => l.type === "newsletter").length;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <AutoRefresh intervalMs={20000} />
      <h1 className="font-display font-bold text-3xl">Leads</h1>
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-5">
          <div className="text-xs font-mono uppercase text-[var(--slate)] mb-1">Corporate inquiries</div>
          <div className="font-display font-bold text-2xl">{corporateCount}</div>
        </div>
        <div className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-5">
          <div className="text-xs font-mono uppercase text-[var(--slate)] mb-1">Newsletter signups</div>
          <div className="font-display font-bold text-2xl">{newsletterCount}</div>
        </div>
      </div>

      {leads.length === 0 ? (
        <p className="text-sm text-[var(--ink-soft)]">No leads yet.</p>
      ) : (
        <div className="border border-[var(--line-strong)] rounded overflow-hidden overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--paper-sunk)]">
              <tr>
                <th className="text-left px-3 py-2">Type</th>
                <th className="text-left px-3 py-2">Name</th>
                <th className="text-left px-3 py-2">Organization</th>
                <th className="text-left px-3 py-2">Email</th>
                <th className="text-left px-3 py-2">Phone</th>
                <th className="text-left px-3 py-2">Message</th>
                <th className="text-left px-3 py-2">Received</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((l) => (
                <tr key={l.id} className="border-t border-[var(--line)] align-top">
                  <td className="px-3 py-2">
                    <span
                      className={`text-xs font-mono uppercase ${l.type === "corporate_inquiry" ? "text-[var(--copper-strong)]" : "text-[var(--slate)]"}`}
                    >
                      {TYPE_LABEL[l.type] ?? l.type}
                    </span>
                  </td>
                  <td className="px-3 py-2">{l.fullName ?? "—"}</td>
                  <td className="px-3 py-2">{l.organization ?? "—"}</td>
                  <td className="px-3 py-2 font-mono text-xs">{l.email}</td>
                  <td className="px-3 py-2 font-mono text-xs">{l.phone ?? "—"}</td>
                  <td className="px-3 py-2 max-w-xs">{l.message ?? "—"}</td>
                  <td className="px-3 py-2 font-mono text-xs text-[var(--slate)] whitespace-nowrap">
                    {formatDateTime(l.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
