import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DashboardView from "./dashboard-view";

export default async function HomePage() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return (
      <main className="setup-state">
        <div className="setup-card">
          <div className="brand-mark">✿</div>
          <h1>Подключите Supabase</h1>
          <p>Чтобы войти в BloomOS, добавьте URL проекта и публичный ключ в <code>.env.local</code>. Инструкция находится в README.</p>
        </div>
      </main>
    );
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: membership, error } = await supabase
    .from("tenant_members")
    .select("tenant_id, role, tenants(name), branches(name)")
    .eq("user_id", user.id)
    .eq("status", "active")
    .limit(1)
    .maybeSingle();

  if (error) {
    return (
      <main className="setup-state">
        <div className="setup-card">
          <h1>Не удалось загрузить магазин</h1>
          <p>Проверьте, что миграции BloomOS применены в Supabase и политики доступа включены.</p>
          <code>{error.message}</code>
        </div>
      </main>
    );
  }

  if (!membership) redirect("/onboarding");

  const tenant = Array.isArray(membership.tenants) ? membership.tenants[0] : membership.tenants;
  const branch = Array.isArray(membership.branches) ? membership.branches[0] : membership.branches;
  const displayName = user.user_metadata?.full_name || user.email?.split("@")[0] || "друг";

  return (
    <DashboardView
      storeName={tenant?.name || "Ваш магазин"}
      branchName={branch?.name || "Основной филиал"}
      userName={displayName}
    />
  );
}
