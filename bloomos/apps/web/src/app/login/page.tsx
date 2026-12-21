"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Flower2, LoaderCircle, LockKeyhole, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");

    try {
      const supabase = createClient();
      if (mode === "login") {
        const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
        if (authError) throw authError;
        router.push("/");
        router.refresh();
      } else {
        const { data, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: name }, emailRedirectTo: `${window.location.origin}/auth/callback` },
        });
        if (authError) throw authError;
        if (data.session) {
          router.push("/");
          router.refresh();
        } else {
          setMessage("Проверьте почту — отправили ссылку для подтверждения аккаунта.");
        }
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Не удалось выполнить вход. Попробуйте ещё раз.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-decoration auth-decoration-one"/><div className="auth-decoration auth-decoration-two"/>
      <section className="auth-card">
        <a className="auth-brand" href="/"><span className="auth-brand-mark"><Flower2 size={22}/></span><span>bloom<span>os</span></span></a>
        <div className="auth-intro"><div className="auth-eyebrow">FLOWER BUSINESS OS</div><h1>{mode === "login" ? "С возвращением" : "Создайте аккаунт"}</h1><p>{mode === "login" ? "Войдите, чтобы продолжить управлять своим цветочным бизнесом." : "Начните собирать свой цветочный бизнес в одном месте."}</p></div>
        <div className="auth-tabs"><button className={mode === "login" ? "selected" : ""} onClick={() => {setMode("login");setError("");setMessage("");}}>Войти</button><button className={mode === "signup" ? "selected" : ""} onClick={() => {setMode("signup");setError("");setMessage("");}}>Регистрация</button></div>
        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === "signup" && <label>Ваше имя<div className="auth-input"><input value={name} onChange={e => setName(e.target.value)} placeholder="Как к вам обращаться" required autoComplete="name"/></div></label>}
          <label>Email<div className="auth-input"><Mail size={17}/><input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="name@example.com" required autoComplete="email"/></div></label>
          <label>Пароль<div className="auth-input"><LockKeyhole size={17}/><input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Минимум 8 символов" minLength={8} required autoComplete={mode === "login" ? "current-password" : "new-password"}/></div></label>
          {error && <div className="auth-alert auth-error">{error}</div>}
          {message && <div className="auth-alert auth-success">{message}</div>}
          <button className="auth-submit" disabled={busy}>{busy ? <LoaderCircle size={17} className="spin"/> : null}{mode === "login" ? "Войти в BloomOS" : "Создать аккаунт"}{!busy && <ArrowRight size={16}/>}</button>
        </form>
        <div className="auth-footnote">Продолжая, вы соглашаетесь с условиями использования BloomOS.</div>
      </section>
      <div className="auth-side-note"><span>✳</span> Больше времени на цветы. Меньше — на рутину.</div>
    </main>
  );
}
