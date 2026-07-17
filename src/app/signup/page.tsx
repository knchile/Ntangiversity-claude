import Link from "next/link";
import { signupAction } from "@/actions/auth";

export default function SignupPage({
  searchParams,
}: {
  searchParams: { error?: string; ref?: string };
}) {
  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <h1 className="font-display font-bold text-3xl mb-2">Start learning free</h1>
      <p className="text-[var(--ink-soft)] mb-8">
        Your phone number is all you need — we'll send a one-time code to verify it.
      </p>

      {searchParams.error && (
        <div className="mb-6 border-l-2 border-[var(--crit)] bg-[var(--copper-soft)] px-4 py-3 text-sm">
          {searchParams.error}
        </div>
      )}

      <form action={signupAction} className="space-y-4">
        {searchParams.ref && <input type="hidden" name="ref" value={searchParams.ref} />}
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
          <label className="block text-sm font-medium mb-1">
            Email <span className="text-[var(--slate)] font-normal">(optional)</span>
          </label>
          <input
            name="email"
            type="email"
            className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2"
            placeholder="you@example.com"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Password</label>
          <input
            name="password"
            required
            type="password"
            minLength={6}
            className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2"
            placeholder="At least 6 characters"
          />
        </div>
        <button
          type="submit"
          className="w-full bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-4 py-2.5"
        >
          Send me a code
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
