import { verifyOtpAction, resendOtpAction } from "@/actions/auth";
import { prisma } from "@/lib/db";

export default async function VerifyOtpPage({
  searchParams,
}: {
  searchParams: { phone?: string; purpose?: string; error?: string; devcode?: string; resent?: string };
}) {
  const phone = searchParams.phone ?? "";
  const purpose = searchParams.purpose ?? "signup";
  const user = phone ? await prisma.user.findUnique({ where: { phone } }) : null;

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <h1 className="font-display font-bold text-3xl mb-2">Enter your code</h1>
      <p className="text-[var(--ink-soft)] mb-2">
        We sent a 6-digit code to <span className="font-mono">{user?.email ?? "your email"}</span>.
      </p>

      {searchParams.devcode && (
        <div className="mb-6 border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm">
          <strong>Dev mode:</strong> no email provider is connected in this environment, so here's the code that
          would have been emailed — <span className="font-mono text-base">{searchParams.devcode}</span>
        </div>
      )}
      {searchParams.resent && !searchParams.devcode && (
        <div className="mb-6 border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm">
          A new code was issued.
        </div>
      )}
      {searchParams.error && (
        <div className="mb-6 border-l-2 border-[var(--crit)] bg-[var(--copper-soft)] px-4 py-3 text-sm">
          {searchParams.error}
        </div>
      )}

      <form action={verifyOtpAction} className="space-y-4">
        <input type="hidden" name="phone" value={phone} />
        <input type="hidden" name="purpose" value={purpose} />
        <div>
          <label className="block text-sm font-medium mb-1">6-digit code</label>
          <input
            name="code"
            required
            inputMode="numeric"
            maxLength={6}
            className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2 tracking-[0.3em] text-center text-lg font-mono"
            placeholder="••••••"
          />
        </div>
        <button
          type="submit"
          className="w-full bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-4 py-2.5"
        >
          Verify
        </button>
      </form>

      <form action={resendOtpAction} className="mt-4">
        <input type="hidden" name="phone" value={phone} />
        <input type="hidden" name="purpose" value={purpose} />
        <button type="submit" className="text-sm text-[var(--copper-strong)] font-medium">
          Resend code
        </button>
      </form>
    </div>
  );
}
