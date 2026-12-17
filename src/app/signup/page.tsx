import Link from "next/link";
import { signupAction } from "@/actions/auth";
import { PasswordField } from "@/components/PasswordField";
import { HONEYPOT_FIELD } from "@/lib/spam";

export default function SignupPage({
  searchParams,
}: {
  searchParams: { error?: string; ref?: string };
}) {
  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <h1 className="font-display font-bold text-3xl mb-2">Start learning free</h1>
      <p className="text-[var(--ink-soft)] mb-8">Create your account and get started right away — no waiting.</p>

      {searchParams.error && (
        <div className="mb-6 border-l-2 border-[var(--crit)] bg-[var(--copper-soft)] px-4 py-3 text-sm">
          {searchParams.error}
        </div>
      )}

      <form action={signupAction} className="space-y-4">
        {searchParams.ref && <input type="hidden" name="ref" value={searchParams.ref} />}
        {/* Bot trap — hidden from people (and screen readers); bots fill it in. See signupAction. */}
        <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
          <label>
            Leave this empty
            <input type="text" name={HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" defaultValue="" />
          </label>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Full name</label>
          <input
            name="fullName"
            required
            className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2"
            placeholder="Chanda Zulu"
          />
        </div>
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
        <div>
          <label className="block text-sm font-medium mb-1">Email</label>
          <input
            name="email"
            type="email"
            required
            className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2"
            placeholder="you@example.com"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Password</label>
          <PasswordField name="password" required minLength={6} placeholder="At least 6 characters" autoComplete="new-password" />
        </div>
        <button
          type="submit"
          className="w-full bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-4 py-2.5"
        >
          Create account
        </button>
      </form>

      <p className="mt-6 text-sm text-[var(--ink-soft)]">
        Already have an account?{" "}
        <Link href="/login" className="text-[var(--copper-strong)] font-medium">
          Log in
        </Link>
      </p>
    </div>
  );
}
