import { prisma } from "@/lib/db";

export async function PromoBanners() {
  const banners = await prisma.promoBanner.findMany({
    where: { active: true },
    orderBy: { orderIndex: "asc" },
  });
  if (banners.length === 0) return null;

  return (
    <div className="py-4 space-y-3">
      {banners.map((b) => {
        const content = (
          <div className="flex items-center gap-4 border border-[var(--line-strong)] bg-[var(--copper-soft)] rounded-lg p-4 overflow-hidden">
            {b.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={b.imageUrl} alt="" className="h-14 w-14 rounded object-cover shrink-0" loading="lazy" />
            )}
            <div className="min-w-0">
              <div className="font-display font-bold">{b.title}</div>
              {b.body && <div className="text-sm text-[var(--ink-soft)] truncate">{b.body}</div>}
            </div>
          </div>
        );
        return b.linkUrl ? (
          <a key={b.id} href={b.linkUrl} className="block hover:opacity-90">
            {content}
          </a>
        ) : (
          <div key={b.id}>{content}</div>
        );
      })}
    </div>
  );
}
