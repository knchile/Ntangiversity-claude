import Link from "next/link";
import { logoutAction } from "@/actions/auth";

export function Nav({
  user,
  unreadCount = 0,
}: {
  user: { fullName: string; role: string } | null;
  unreadCount?: number;
}) {
  return (
    <header className="border-b border-[var(--line)] bg-[var(--paper-raised)]/90 backdrop-blur-md shadow-sm sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/icon.png"
            alt=""
            className="h-9 w-9 rounded-md bg-white object-cover"
          />
          <span className="font-display font-bold text-xl tracking-tight">
            Ntangiversity<span className="text-[var(--copper)]">.</span>
          </span>
        </Link>
        <nav className="hidden sm:flex items-center gap-5 text-sm text-[var(--ink-soft)]">
          <Link href="/courses" className="hover:text-[var(--ink)]">
            Courses
          </Link>
          <Link href="/bundles" className="hover:text-[var(--ink)]">
            Bundles
          </Link>
          <Link href="/pro" className="hover:text-[var(--ink)]">
            Pro
          </Link>
          <Link href="/calendar" className="hover:text-[var(--ink)]">
            Calendar
          </Link>
          <Link href="/business" className="hover:text-[var(--ink)]">
            For Business
          </Link>
          <Link href="/instructor/apply" className="hover:text-[var(--ink)]">
            Become an Instructor
          </Link>
          {user?.role === "instructor" && (
            <Link href="/instructor" className="hover:text-[var(--ink)]">
              Instructor Studio
            </Link>
          )}
          {user?.role === "admin" && (
            <Link href="/admin" className="hover:text-[var(--ink)]">
              Admin
            </Link>
          )}
        </nav>
        <div className="flex items-center gap-3">
          {user ? (
            <>
              <Link href="/notifications" className="relative text-sm text-[var(--ink-soft)] hover:text-[var(--ink)]" aria-label="Notifications">
                🔔
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 flex">
                    <span className="absolute inline-flex h-full w-full rounded-full bg-[var(--copper)] opacity-60 animate-ping" />
                    <span className="relative bg-[var(--copper)] text-white text-[0.6rem] font-mono rounded-full px-1.5 py-0.5 leading-none">
                      {unreadCount}
                    </span>
                  </span>
                )}
              </Link>
              <Link
                href="/dashboard"
                className="text-sm font-medium px-3 py-1.5 rounded border border-[var(--line-strong)] hover:bg-[var(--paper-sunk)]"
              >
                {user.fullName.split(" ")[0]}
              </Link>
              <form action={logoutAction}>
                <button className="text-sm text-[var(--slate)] hover:text-[var(--ink)]">Log out</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="text-sm text-[var(--ink-soft)] hover:text-[var(--ink)]">
                Log in
              </Link>
              <Link
                href="/signup"
                className="text-sm font-semibold px-3 py-1.5 rounded bg-[var(--copper)] text-white hover:bg-[var(--copper-strong)]"
              >
                Start Learning Free
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
