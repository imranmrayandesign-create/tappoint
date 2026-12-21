"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Flower2, LoaderCircle, Store } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

function toSlug(value: string) {
  const transliteration: Record<string, string> = {
    а:"a", б:"b", в:"v", г:"h", ґ:"g", д:"d", е:"e", є:"ie", ж:"zh", з:"z", и:"y", і:"i", ї:"yi", й:"i",
    к:"k", л:"l", м:"m", н:"n", о:"o", п:"p", р:"r", с:"s", т:"t", у:"u", ф:"f", х:"kh", ц:"ts",
    ч:"ch", ш:"sh", щ:"shch", ь:"", ю:"iu", я:"ia", ы:"y", э:"e", ё:"yo",ъ:""
  };
  return value.toLowerCase().split("").map(char => transliteration[char] ?? char)
    .join("").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
}

export default function OnboardingPage() {
  const router = useRouter();
  const [storeName, setStoreName] = useState("");
  const [branchName, setBranchName] = useState("Основной филиал");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const slug = useMemo(() => toSlug(storeName), [storeName]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const supabase = createClient();
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        router.replace("/login");
        return;
      }
      const { error: rpcError } = await supabase.rpc("create_tenant", {
        tenant_name: storeName.trim(),
        tenant_slug: slug,
        first_branch_name: branchName.trim() || "Основной филиал",
      });
      if (rpcError) throw rpcError;
      router.replace("/");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Не удалось создать магазин.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-decoration auth-decoration-one"/><div className="auth-decoration auth-decoration-two"/>
      <section className="auth-card onboarding-card">
        <a className="auth-brand" href="/"><span className="auth-brand-mark"><Flower2 size={22}/></span><span>bloom<span>os</span></span></a>
        <div className="auth-intro"><div className="auth-eyebrow">ВАШЕ РАБОЧЕЕ ПРОСТРАНСТВО</div><h1>Создадим ваш магазин</h1><p>Начните с названия. Позже сможете добавить филиалы, сотрудников и настроить витрину.</p></div>
        <form className="auth-form" onSubmit={handleSubmit}>
          <label>Название магазина<div className="auth-input"><Store size={17}/><input value={storeName} onChange={event => setStoreName(event.target.value)} placeholder="Например, Flora Studio" minLength={2} maxLength={80} required autoFocus/></div></label>
          <label>Первый филиал<div className="auth-input"><input value={branchName} onChange={event => setBranchName(event.target.value)} placeholder="Основной филиал" maxLength={80}/></div></label>
          <div className="slug-preview"><span>Адрес магазина</span><strong>bloomos.app/{slug || "your-store"}</strong></div>
          {error && <div className="auth-alert auth-error">{error}</div>}
          <button className="auth-submit" disabled={busy || slug.length < 2}>{busy ? <LoaderCircle size={17} className="spin"/> : null}Создать магазин{!busy && <ArrowRight size={16}/>}</button>
        </form>
        <div className="auth-footnote">Создание магазина автоматически назначит вас его владельцем.</div>
      </section>
      <div className="auth-side-note"><span>✳</span> Пространство, в котором цветочный бизнес растёт.</div>
    </main>
  );
}
