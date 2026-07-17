import { forgotPasswordAction } from "@/actions/auth";

export default function ForgotPasswordPage({ searchParams }: { searchParams: { error?: string } }) {
  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <h1 className="font-display font-bold text-3xl mb-2">Reset your password</h1>
      <p className="text-[var(--ink-soft)] mb-8">We'll send a verification code to your phone.</p>
      {searchParams.error && (
        <div className="mb-6 border-l-2 border-[var(--crit)] bg-[var(--copper-soft)] px-4 py-3 text-sm">
          {searchParams.error}
        </div>
      )}
      <form action={forgotPasswordAction} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Phone number</label>
          <input
            name="phone"
            required
            type="tel"
            className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2"
            placeholder="+260 97 000 0000"
          />
        </div>
        <button
          type="submit"
          className="w-full bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-4 py-2.5"
        >
          Send code
        </button>
      </form>
    </div>
  );
}
