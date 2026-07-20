import { recoverAdminAction } from "@/actions/bootstrap";

export default function AdminBootstrapPage({ searchParams }: { searchParams: { error?: string } }) {
  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <h1 className="font-display font-bold text-3xl mb-2">Admin recovery</h1>
      <p className="text-[var(--ink-soft)] mb-8">
        Requires the recovery key set as <code className="font-mono text-sm">ADMIN_RECOVERY_KEY</code> in your
        hosting provider's environment variables — only whoever controls that can use this page. If the phone
        number below matches an existing account, it's promoted to admin (and its email/password updated if you
        fill those in). If not, a new admin account is created.
      </p>

      {searchParams.error && (
        <div className="mb-6 border-l-2 border-[var(--crit)] bg-[var(--copper-soft)] px-4 py-3 text-sm">
          {searchParams.error}
        </div>
      )}

      <form action={recoverAdminAction} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Recovery key</label>
          <input
            name="recoveryKey"
            required
            type="password"
            className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Phone number</label>
          <input
            name="phone"
            required
            type="tel"
            className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2"
            placeholder="0964490577"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">
            Full name <span className="text-[var(--slate)] font-normal">(only needed for a brand-new account)</span>
          </label>
          <input
            name="fullName"
            className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">
            Email <span className="text-[var(--slate)] font-normal">(leave blank to keep unchanged)</span>
          </label>
          <input
            name="email"
            type="email"
            className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">
            Password <span className="text-[var(--slate)] font-normal">(leave blank to keep unchanged)</span>
          </label>
          <input
            name="password"
            type="password"
            minLength={6}
            className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2"
          />
        </div>
        <button
          type="submit"
          className="w-full bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-4 py-2.5"
        >
          Set admin account
        </button>
      </form>
    </div>
  );
}
