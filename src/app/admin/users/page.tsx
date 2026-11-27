import { requireAdmin } from "@/lib/auth";
import { UserActions } from "@/app/admin/admin-forms";
import { PageTitle } from "@/components/ui";
import { formatDate } from "@/lib/orders";
import { createClient } from "@/lib/supabase/server";
import { card } from "@/lib/ui";

export default async function AdminUsers() {
  const me = await requireAdmin(); // also checked in the layout
  const supabase = await createClient();
  const { data: users, error } = await supabase
    .from("profiles")
    .select("id, email, full_name, phone, role, status, created_at")
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw new Error(error.message);

  return (
    <>
      <title>Users · Admin</title>
      <PageTitle title="Users" />
      <ul className={`${card} divide-y divide-line`}>
        {users.map((u) => (
          <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <p className="font-medium">
                {u.full_name || "No name"}
                {u.role === "admin" && (
                  <span className="ml-2 rounded-full bg-accent/15 px-2 py-0.5 text-xs text-accent">
                    Admin
                  </span>
                )}
                {!u.status && (
                  <span className="ml-2 rounded-full bg-bad/15 px-2 py-0.5 text-xs text-bad">
                    Blocked
                  </span>
                )}
              </p>
              <p className="text-sm text-muted">
                {u.email}
                {u.phone && ` · ${u.phone}`} · joined {formatDate(u.created_at)}
              </p>
            </div>
            {u.id === me?.id ? (
              <span className="text-sm text-muted">This is you</span>
            ) : (
              <UserActions userId={u.id} role={u.role} active={u.status} />
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
