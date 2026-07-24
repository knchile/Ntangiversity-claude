import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { formatZmw } from "@/lib/format";

const METHOD_LABEL: Record<string, string> = {
  mtn_momo: "MTN Mobile Money",
  airtel_money: "Airtel Money",
  zamtel_money: "Zamtel Money",
  card: "Card",
  bank_transfer: "Bank Transfer",
};

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-[var(--ink-soft)]">{label}</span>
      <span className={`font-semibold text-right ${mono ? "font-mono text-xs" : ""}`}>{value}</span>
    </div>
  );
}

export default async function ReceiptPage({ params }: { params: { paymentId: string } }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const payment = await prisma.payment.findUnique({ where: { id: params.paymentId } });
  if (!payment) notFound();
  if (payment.userId !== user.id && user.role !== "admin") notFound();
  if (payment.status !== "successful") notFound();

  const payer = payment.userId === user.id ? user : await prisma.user.findUnique({ where: { id: payment.userId } });

  let itemLabel = "Ntangiversity Pro subscription (1 month)";
  if (payment.courseId) {
    const course = await prisma.course.findUnique({ where: { id: payment.courseId } });
    itemLabel = course?.title ?? "Course enrollment";
  } else if (payment.bundleId) {
    const bundle = await prisma.bundle.findUnique({ where: { id: payment.bundleId } });
    itemLabel = bundle ? `${bundle.title} (bundle)` : "Bundle enrollment";
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-16">
      <div className="border border-[var(--line-strong)] rounded-lg p-8 bg-[var(--paper-raised)]">
        <div className="flex items-center justify-between mb-8 gap-4">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/icon.png" alt="Ntangiversity" className="h-10 w-10 rounded shrink-0" />
            <div>
              <div className="font-display font-bold">Ntangiversity</div>
              <div className="text-xs text-[var(--slate)]">Ntangi Technologies</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs uppercase tracking-wide text-[var(--slate)]">Receipt</div>
            <div className="font-mono text-xs text-[var(--slate)] break-all">{payment.providerReference}</div>
          </div>
        </div>

        <div className="inline-block bg-[var(--pine)] text-white text-xs font-display font-bold uppercase tracking-wide rounded-full px-4 py-1.5 mb-6">
          Payment Successful
        </div>

        <div className="space-y-3 text-sm border-t border-[var(--line)] pt-4">
          <Row label="Billed to" value={payer?.fullName ?? "—"} />
          <Row label="Item" value={itemLabel} />
          <Row label="Amount" value={formatZmw(payment.amount)} />
          <Row label="Payment method" value={METHOD_LABEL[payment.paymentMethod] ?? payment.paymentMethod} />
          <Row
            label="Date"
            value={payment.createdAt.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })}
          />
          <Row label="Reference" value={payment.providerReference} mono />
        </div>

        <p className="text-xs text-[var(--slate)] mt-8 border-t border-[var(--line)] pt-4 text-center">
          Ntangi Technologies · Ntangiversity.com · WhatsApp +260964490577
        </p>
      </div>
    </div>
  );
}
