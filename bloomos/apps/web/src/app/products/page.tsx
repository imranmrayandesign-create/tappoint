import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createProduct, deleteProduct } from "./actions";

type Product = {
  id: string;
  name: string;
  sku: string | null;
  description: string | null;
  price: number;
  is_available: boolean;
  is_published: boolean;
  created_at: string;
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  const params = await searchParams;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return <main className="setup-state"><div className="setup-card"><h1>Подключите Supabase</h1><p>Добавьте URL проекта и публичный ключ в .env.local, чтобы открыть каталог.</p></div></main>;
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: membership, error: membershipError } = await supabase
    .from("tenant_members")
    .select("tenant_id, tenants(name)")
    .eq("user_id", user.id)
    .eq("status", "active")
    .limit(1)
    .maybeSingle();

  if (membershipError || !membership) redirect("/onboarding");

  const { data, error } = await supabase
    .from("products")
    .select("id,name,sku,description,price,is_available,is_published,created_at")
    .eq("tenant_id", membership.tenant_id)
    .order("created_at", { ascending: false });

  const products = (data ?? []) as Product[];
  const tenant = Array.isArray(membership.tenants) ? membership.tenants[0] : membership.tenants;
  const currency = new Intl.NumberFormat("uk-UA", { style: "currency", currency: "UAH", maximumFractionDigits: 0 });

  return (
    <main className="catalog-page">
      <header className="catalog-topbar">
        <Link href="/" className="catalog-back">← BloomOS</Link>
        <span>{tenant?.name || "Магазин"}</span>
      </header>
      <div className="catalog-content">
        <div className="catalog-heading">
          <div><div className="catalog-eyebrow">УПРАВЛЕНИЕ МАГАЗИНОМ</div><h1>Товары</h1><p>Каталог букетов, композиций и дополнительных товаров.</p></div>
          <Link href="/" className="catalog-secondary">← Обзор</Link>
        </div>

        {params.error && <div className="catalog-alert catalog-alert-error">{params.error}</div>}
        {params.success && <div className="catalog-alert catalog-alert-success">{params.success}</div>}
        {error && <div className="catalog-alert catalog-alert-error">Не удалось загрузить каталог: {error.message}</div>}

        <section className="catalog-stats">
          <div><span>Всего товаров</span><strong>{products.length}</strong></div>
          <div><span>Доступны</span><strong>{products.filter((p) => p.is_available).length}</strong></div>
          <div><span>Опубликованы</span><strong>{products.filter((p) => p.is_published).length}</strong></div>
        </section>

        <div className="catalog-layout">
          <section className="catalog-panel">
            <div className="catalog-panel-heading"><div><h2>Каталог</h2><p>Данные загружаются из вашей базы</p></div><span>{products.length} поз.</span></div>
            {products.length ? (
              <div className="catalog-table-wrap"><table className="catalog-table"><thead><tr><th>НАЗВАНИЕ</th><th>АРТИКУЛ</th><th>ЦЕНА</th><th>СТАТУС</th><th></th></tr></thead><tbody>
                {products.map((product) => <tr key={product.id}>
                  <td><strong>{product.name}</strong>{product.description && <small>{product.description}</small>}</td>
                  <td>{product.sku || "—"}</td>
                  <td className="catalog-price">{currency.format(Number(product.price))}</td>
                  <td><span className={`catalog-status ${product.is_available ? "is-active" : "is-paused"}`}>{product.is_available ? "Доступен" : "Скрыт"}</span></td>
                  <td><form action={deleteProduct}><input type="hidden" name="productId" value={product.id}/><button className="catalog-delete" type="submit" aria-label={`Удалить ${product.name}`} title="Удалить">Удалить</button></form></td>
                </tr>)}
              </tbody></table></div>
            ) : !error ? <div className="catalog-empty"><div>✿</div><strong>Каталог пока пуст</strong><p>Добавьте первый товар — он появится здесь.</p></div> : null}
          </section>

          <aside className="catalog-panel catalog-form-panel">
            <div className="catalog-panel-heading"><div><h2>Новый товар</h2><p>Заполните основные данные</p></div></div>
            <form action={createProduct} className="product-form">
              <label>Название товара<input name="name" placeholder="Например, Букет из 25 роз" required maxLength={120}/></label>
              <label>Цена, ₴<input name="price" type="number" min="0" step="0.01" placeholder="1500" required/></label>
              <label>Артикул <span className="optional-label">необязательно</span><input name="sku" placeholder="ROSE-025" maxLength={64}/></label>
              <label>Описание <span className="optional-label">необязательно</span><textarea name="description" rows={3} placeholder="Состав, размер или особенности товара" maxLength={1000}/></label>
              <button type="submit" className="catalog-submit">＋ Добавить товар</button>
              <p className="catalog-form-note">Новый товар создаётся как доступный, но не опубликованный в онлайн-магазине.</p>
            </form>
          </aside>
        </div>
        <footer className="catalog-footer">BloomOS · Рабочее пространство цветочного бизнеса</footer>
      </div>
    </main>
  );
}
