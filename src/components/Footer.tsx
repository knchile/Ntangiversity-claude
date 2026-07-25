import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-[var(--line-strong)] bg-[var(--paper-raised)] mt-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-wrap justify-between items-center gap-6">
        <div>
          <div className="font-display font-bold">Ntangiversity.</div>
          <div className="text-sm text-[var(--slate)]">Africa's AI and digital skills platform.</div>
        </div>
        <nav className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-[var(--ink-soft)]">
          <Link href="/faq" className="hover:text-[var(--ink)]">FAQ</Link>
          <Link href="/business" className="hover:text-[var(--ink)]">For Business</Link>
          <Link href="/instructor/apply" className="hover:text-[var(--ink)]">Become an Instructor</Link>
        </nav>
        <div className="text-sm text-[var(--slate)] flex flex-wrap gap-x-6 gap-y-1">
          <span>© {new Date().getFullYear()} Ntangi Technologies</span>
          <span className="font-mono">Ntangiversity.com</span>
        </div>
      </div>
      <div className="border-t border-[var(--line)] bg-[var(--paper-sunk)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 text-sm text-[var(--ink-soft)] text-center">
          Designed and maintained by Ntangi Technologies · 0974403007
        </div>
      </div>
    </footer>
  );
}
