import { prisma } from "@/lib/db";
import { claimAdminAction } from "@/actions/bootstrap";

export default async function AdminBootstrapPage({ searchParams }: { searchParams: { error?: string } }) {
  const adminCount = await prisma.user.count({ where: { role: "admin" } });

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <h1 className="font-display font-bold text-3xl mb-2">Claim admin access</h1>
      <p className="text-[var(--ink-soft)] mb-8">
        This works exactly once, only while no admin account exists yet. Sign up normally first if you haven't, then
        enter that phone number here to make it an admin account.
      </p>

      {searchParams.error && (
        <div className="mb-6 border-l-2 border-[var(--crit)] bg-[var(--copper-soft)] px-4 py-3 text-sm">
          {searchParams.error}
        </div>
      )}

      {adminCount > 0 ? (
        <div className="border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm">
          An admin account already exists on this platform. This page can't be used again — log in with that
          account instead.
        </div>
      ) : (
        <form action={claimAdminAction} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Your phone number</label>
            <input
              name="phone"
              required
              type="tel"
              className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2"
              placeholder="+260 97 000 0000"
            />
            <p className="text-xs text-[var(--slate)] mt-1">
              Must match an account you've already signed up and verified.
            </p>
          </div>
          <button
            type="submit"
            className="w-full bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-4 py-2.5"
          >
            Make this account admin
          </button>
        </form>
      )}
    </div>
  );
}
