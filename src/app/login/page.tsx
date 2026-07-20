import Link from "next/link";
import { loginAction } from "@/actions/auth";

export default function LoginPage({ searchParams }: { searchParams: { error?: string; recovered?: string } }) {
  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <h1 className="font-display font-bold text-3xl mb-2">Log in</h1>
      <p className="text-[var(--ink-soft)] mb-8">Welcome back.</p>

      {searchParams.recovered && (
        <div className="mb-6 border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm">
          Admin account set — log in with the phone number and password you just entered.
        </div>
      )}
      {searchParams.error && (
        <div className="mb-6 border-l-2 border-[var(--crit)] bg-[var(--copper-soft)] px-4 py-3 text-sm">
          {searchParams.error}
        </div>
      )}

      <form action={loginAction} className="space-y-4">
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
          <label className="block text-sm font-medium mb-1">Password</label>
          <input
            name="password"
            required
            type="password"
            className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2"
          />
        </div>
        <button
          type="submit"
          className="w-full bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-4 py-2.5"
        >
          Log in
        </button>
      </form>

      <p className="mt-4 text-sm">
        <Link href="/forgot-password" className="text-[var(--copper-strong)] font-medium">
          Forgot your password?
        </Link>
      </p>
      <p className="mt-2 text-sm text-[var(--ink-soft)]">
        New here?{" "}
        <Link href="/signup" className="text-[var(--copper-strong)] font-medium">
          Create a free account
        </Link>
      </p>
    </div>
  );
}
