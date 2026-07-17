import { resetPasswordAction } from "@/actions/auth";

export default function ResetPasswordPage({
  searchParams,
}: {
  searchParams: { phone?: string; error?: string };
}) {
  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <h1 className="font-display font-bold text-3xl mb-2">Set a new password</h1>
      {searchParams.error && (
        <div className="mb-6 border-l-2 border-[var(--crit)] bg-[var(--copper-soft)] px-4 py-3 text-sm">
          {searchParams.error}
        </div>
      )}
      <form action={resetPasswordAction} className="space-y-4">
        <input type="hidden" name="phone" value={searchParams.phone ?? ""} />
        <div>
          <label className="block text-sm font-medium mb-1">New password</label>
          <input
            name="password"
            required
            type="password"
            minLength={6}
            className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2"
          />
        </div>
        <button
          type="submit"
          className="w-full bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-4 py-2.5"
        >
          Save password
        </button>
      </form>
    </div>
  );
}
