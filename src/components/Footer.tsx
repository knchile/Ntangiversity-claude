export function Footer() {
  return (
    <footer className="border-t border-[var(--line-strong)] bg-[var(--paper-raised)] mt-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-wrap justify-between items-center gap-4">
        <div>
          <div className="font-display font-bold">Ntangiversity.</div>
          <div className="text-sm text-[var(--slate)]">Africa's AI and digital skills platform.</div>
        </div>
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
