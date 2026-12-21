"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function getActiveTenant() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: membership, error } = await supabase
    .from("tenant_members")
    .select("tenant_id, role")
    .eq("user_id", user.id)
    .eq("status", "active")
    .limit(1)
    .maybeSingle();

  if (error || !membership) redirect("/onboarding");
  return { supabase, tenantId: membership.tenant_id };
}

export async function createProduct(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const priceRaw = String(formData.get("price") ?? "").trim().replace(",", ".");
  const sku = String(formData.get("sku") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const price = Number(priceRaw);

  if (!name || !Number.isFinite(price) || price < 0) {
    redirect("/products?error=Проверьте название и цену товара");
  }

  const { supabase, tenantId } = await getActiveTenant();
  const { error } = await supabase.from("products").insert({
    tenant_id: tenantId,
    name,
    price,
    sku: sku || null,
    description: description || null,
    is_available: true,
    is_published: false,
  });

  if (error) {
    const message = error.code === "23505"
      ? "Товар с таким артикулом уже существует"
      : "Не удалось сохранить товар. Проверьте данные и права доступа";
    redirect(`/products?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/products");
  revalidatePath("/");
  redirect("/products?success=Товар добавлен");
}

export async function deleteProduct(formData: FormData) {
  const id = String(formData.get("productId") ?? "").trim();
  if (!id) redirect("/products?error=Не выбран товар");

  const { supabase, tenantId } = await getActiveTenant();
  const { error } = await supabase
    .from("products")
    .delete()
    .eq("id", id)
    .eq("tenant_id", tenantId);

  if (error) redirect("/products?error=Не удалось удалить товар");
  revalidatePath("/products");
  redirect("/products?success=Товар удалён");
}
