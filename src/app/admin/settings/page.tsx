import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatZmw } from "@/lib/format";
import {
  createCouponAction,
  toggleCouponActiveAction,
  toggleFeaturedAction,
  publishLaunchCoursesAction,
  publishTestCourseAction,
  syncCoursePricesAction,
} from "@/actions/admin";
import { LAUNCH_COURSES } from "@/lib/launchContent";
import { TEST_COURSE_SLUG } from "@/lib/testCourse";

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: {
    published?: string;
    deepened?: string;
    skipped?: string;
    newInstructor?: string;
    tempPassword?: string;
    testCourseReady?: string;
    pricesUpdated?: string;
    pricesSkipped?: string;
  };
}) {
  const coupons = await prisma.coupon.findMany({ orderBy: { id: "desc" } });
  const courses = await prisma.course.findMany({ where: { status: "published" }, orderBy: { title: "asc" } });
  const launchSlugs = LAUNCH_COURSES.map((c) => c.slug);
  const publishedLaunchCount = await prisma.course.count({ where: { slug: { in: launchSlugs } } });
  const justRan = searchParams.published !== undefined || searchParams.skipped !== undefined;
  const testCourse = await prisma.course.findUnique({ where: { slug: TEST_COURSE_SLUG } });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      <h1 className="font-display font-bold text-3xl">Settings</h1>

      <section>
        <h2 className="font-display font-bold text-lg mb-4">Launch content</h2>
        <p className="text-sm text-[var(--ink-soft)] mb-4 max-w-prose">
          Publishes real Ntangiversity courses (full curricula, no placeholders) to the live catalog. Safe to click
          more than once — courses that already exist are left alone, but any new modules or lessons added to a
          course's content since it was last published get added on top, without duplicating or touching what's
          already live.
        </p>

        {justRan && (
          <div className="mb-4 border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm space-y-1">
            <div>
              {searchParams.published} course{searchParams.published === "1" ? "" : "s"} published
              {Number(searchParams.deepened) > 0
                ? `, ${searchParams.deepened} deepened with new content`
                : ""}
              {Number(searchParams.skipped) > 0 ? `, ${searchParams.skipped} already up to date` : ""}.
            </div>
            {searchParams.newInstructor && (
              <div>
                Created the <strong>Ntangiversity Team</strong> instructor account (team@ntangiversity.com).
                Temporary password: <span className="font-mono">{searchParams.tempPassword}</span> — save this
                somewhere safe, it won't be shown again. Log in once to change it, or reassign these courses to a
                named instructor later from Instructor Studio.
              </div>
            )}
          </div>
        )}

        <div className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-5">
          <div className="text-sm mb-4">
            <strong>{publishedLaunchCount} of {LAUNCH_COURSES.length}</strong> launch courses are currently live:
            <ul className="mt-2 space-y-1">
              {LAUNCH_COURSES.map((c) => {
                const live = courses.find((l) => l.slug === c.slug);
                const priceMismatch = live && live.priceZmw !== c.priceZmw;
                return (
                  <li key={c.slug} className="flex items-center gap-2">
                    <span className={live ? "text-[var(--good)]" : "text-[var(--slate)]"}>
                      {live ? "●" : "○"}
                    </span>
                    <span>{c.title}</span>
                    <span className="text-[var(--slate)] font-mono text-xs">
                      {priceMismatch ? (
                        <>
                          <span className="line-through">{formatZmw(live!.priceZmw)}</span>{" "}
                          <span className="text-[var(--warn)]">→ {formatZmw(c.priceZmw)} pending sync</span>
                        </>
                      ) : (
                        formatZmw(c.priceZmw)
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="flex flex-wrap gap-3">
            <form action={publishLaunchCoursesAction}>
              <button className="bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-5 py-2.5 text-sm">
                {publishedLaunchCount === LAUNCH_COURSES.length ? "Sync launch content" : "Publish launch courses"}
              </button>
            </form>
            <form action={syncCoursePricesAction}>
              <button className="border border-[var(--line-strong)] font-semibold rounded px-5 py-2.5 text-sm hover:bg-[var(--paper-sunk)]">
                Sync pricing to live courses
              </button>
            </form>
          </div>
          {searchParams.pricesUpdated !== undefined && (
            <div className="mt-4 border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm">
              {searchParams.pricesUpdated} course price{searchParams.pricesUpdated === "1" ? "" : "s"} updated
              {Number(searchParams.pricesSkipped) > 0 ? `, ${searchParams.pricesSkipped} already matched` : ""}.
            </div>
          )}
        </div>
      </section>

      <section>
        <h2 className="font-display font-bold text-lg mb-4">Payment test course</h2>
        <p className="text-sm text-[var(--ink-soft)] mb-4 max-w-prose">
          A ZMW 2 course that exists only to test the real mobile money checkout without spending a meaningful
          amount. Not featured, not part of the real catalog.
        </p>

        {searchParams.testCourseReady && (
          <div className="mb-4 border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm">
            Test course is live.
          </div>
        )}

        <div className="border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded p-5 flex items-center justify-between gap-4 flex-wrap">
          {testCourse ? (
            <div className="text-sm">
              <span className="text-[var(--good)]">●</span> Live at{" "}
              <Link href={`/courses/${testCourse.slug}`} className="font-semibold text-[var(--copper-strong)]">
                /courses/{testCourse.slug}
              </Link>{" "}
              — {formatZmw(testCourse.priceZmw)}
            </div>
          ) : (
            <div className="text-sm text-[var(--slate)]">Not created yet.</div>
          )}
          <form action={publishTestCourseAction}>
            <button className="bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-5 py-2.5 text-sm">
              {testCourse ? "Re-check test course" : "Create test course"}
            </button>
          </form>
        </div>
      </section>

      <section>
        <h2 className="font-display font-bold text-lg mb-4">Coupons</h2>
        <form action={createCouponAction} className="grid sm:grid-cols-4 gap-2 mb-5">
          <input name="code" required placeholder="CODE" className="rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2 text-sm uppercase" />
          <select name="discountType" className="rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2 text-sm">
            <option value="percentage">% off</option>
            <option value="fixed">ZMW off</option>
          </select>
          <input name="discountValue" type="number" required placeholder="Value" className="rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2 text-sm" />
          <input name="usageLimit" type="number" placeholder="Usage limit (optional)" className="rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2 text-sm" />
          <button className="sm:col-span-4 bg-[var(--copper)] hover:bg-[var(--copper-strong)] text-white font-semibold rounded px-4 py-2 text-sm">
            Create coupon
          </button>
        </form>
        <div className="border border-[var(--line-strong)] rounded overflow-hidden overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--paper-sunk)]">
              <tr>
                <th className="text-left px-3 py-2">Code</th>
                <th className="text-left px-3 py-2">Discount</th>
                <th className="text-left px-3 py-2">Used</th>
                <th className="text-left px-3 py-2">Status</th>
                <th className="text-left px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {coupons.map((c) => (
                <tr key={c.id} className="border-t border-[var(--line)]">
                  <td className="px-3 py-2 font-mono">{c.code}</td>
                  <td className="px-3 py-2">{c.discountType === "percentage" ? `${c.discountValue}%` : formatZmw(c.discountValue)}</td>
                  <td className="px-3 py-2 font-mono">
                    {c.timesUsed}
                    {c.usageLimit ? ` / ${c.usageLimit}` : ""}
                  </td>
                  <td className="px-3 py-2">
                    <span className={c.active ? "text-[var(--good)]" : "text-[var(--slate)]"}>{c.active ? "active" : "inactive"}</span>
                  </td>
                  <td className="px-3 py-2">
                    <form action={toggleCouponActiveAction}>
                      <input type="hidden" name="couponId" value={c.id} />
                      <button className="text-xs font-semibold text-[var(--copper-strong)]">
                        {c.active ? "Deactivate" : "Activate"}
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="font-display font-bold text-lg mb-4">Featured on landing page</h2>
        <div className="space-y-2">
          {courses.map((c) => (
            <div key={c.id} className="flex items-center justify-between border border-[var(--line-strong)] bg-[var(--paper-raised)] rounded px-4 py-2.5 text-sm">
              <span>{c.title}</span>
              <form action={toggleFeaturedAction}>
                <input type="hidden" name="courseId" value={c.id} />
                <button className={`text-xs font-semibold ${c.isFeatured ? "text-[var(--good)]" : "text-[var(--slate)]"}`}>
                  {c.isFeatured ? "★ Featured" : "☆ Feature this"}
                </button>
              </form>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
