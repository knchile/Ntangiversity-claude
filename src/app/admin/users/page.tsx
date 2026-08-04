import Link from "next/link";
import { prisma } from "@/lib/db";
import { suspendUserAction, activateUserAction, changeRoleAction } from "@/actions/admin";

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: { q?: string; role?: string; deleted?: string; deleteError?: string; activated?: string };
}) {
  const where: Record<string, unknown> = {};
  if (searchParams.q) where.fullName = { contains: searchParams.q, mode: "insensitive" };
  if (searchParams.role) where.role = searchParams.role;

  const users = await prisma.user.findMany({ where, orderBy: { createdAt: "desc" }, take: 100 });

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <h1 className="font-display font-bold text-3xl">Users</h1>

      {searchParams.deleted && (
        <div className="border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm">
          Account deleted.
        </div>
      )}
      {searchParams.deleteError && (
        <div className="border-l-2 border-[var(--crit)] bg-[var(--copper-soft)] px-4 py-3 text-sm">
          {searchParams.deleteError}
        </div>
      )}
      {searchParams.activated && (
        <div className="border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3 text-sm">
          Account activated — they can log in directly now, no code needed.
        </div>
      )}

      <form method="GET" className="flex gap-3">
        <input
          name="q"
          defaultValue={searchParams.q}
          placeholder="Search by name..."
          className="flex-1 rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2 text-sm"
        />
        <select name="role" defaultValue={searchParams.role} className="rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2 text-sm">
          <option value="">All roles</option>
          <option value="student">Student</option>
          <option value="instructor">Instructor</option>
          <option value="admin">Admin</option>
        </select>
        <button className="bg-[var(--copper)] text-white rounded px-4 py-2 text-sm font-semibold">Filter</button>
      </form>

      <div className="border border-[var(--line-strong)] rounded overflow-hidden overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[var(--paper-sunk)]">
            <tr>
              <th className="text-left px-3 py-2">Name</th>
              <th className="text-left px-3 py-2">Email</th>
              <th className="text-left px-3 py-2">Phone</th>
              <th className="text-left px-3 py-2">Role</th>
              <th className="text-left px-3 py-2">Status</th>
              <th className="text-left px-3 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t border-[var(--line)]">
                <td className="px-3 py-2">{u.fullName}</td>
                <td className="px-3 py-2 font-mono text-xs">{u.email}</td>
                <td className="px-3 py-2 font-mono text-xs">{u.phone}</td>
                <td className="px-3 py-2">
                  <form action={changeRoleAction} className="flex items-center gap-1">
                    <input type="hidden" name="userId" value={u.id} />
                    <select
                      name="role"
                      defaultValue={u.role}
                      className="rounded border border-[var(--line-strong)] bg-[var(--paper)] px-1.5 py-1 text-xs"
                    >
                      <option value="student">student</option>
                      <option value="instructor">instructor</option>
                      <option value="admin">admin</option>
                    </select>
                    <button className="text-xs font-semibold text-[var(--copper-strong)]">Set</button>
                  </form>
                </td>
                <td className="px-3 py-2">
                  <span
                    className={
                      u.status === "active" ? "text-[var(--good)]" : u.status === "suspended" ? "text-[var(--crit)]" : "text-[var(--warn)]"
                    }
                  >
                    {u.status}
                  </span>
                </td>
                <td className="px-3 py-2">
                  <div className="flex items-center gap-3">
                    {u.status === "suspended" ? (
                      <form action={activateUserAction}>
                        <input type="hidden" name="userId" value={u.id} />
                        <button className="text-[var(--good)] font-semibold text-xs">Reactivate</button>
                      </form>
                    ) : u.status === "pending_verification" ? (
                      <form action={activateUserAction}>
                        <input type="hidden" name="userId" value={u.id} />
                        <button className="text-[var(--good)] font-semibold text-xs">Activate</button>
                      </form>
                    ) : (
                      <form action={suspendUserAction}>
                        <input type="hidden" name="userId" value={u.id} />
                        <button className="text-[var(--crit)] font-semibold text-xs">Suspend</button>
                      </form>
                    )}
                    {u.role !== "admin" && (
                      <Link href={`/admin/users/${u.id}/delete`} className="text-[var(--crit)] font-semibold text-xs">
                        Delete
                      </Link>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
