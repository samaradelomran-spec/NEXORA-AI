"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, LockKeyhole, Mail } from "lucide-react";
import { getSupabaseBrowserClient } from "../../lib/supabase/client";

type OAuthProvider = "google" | "azure" | "apple";

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const configured = Boolean(getSupabaseBrowserClient());

  async function signInWithProvider(provider: OAuthProvider) {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) { setMessage("تسجيل الدخول غير متاح بعد: يجب إعداد Supabase أولاً."); return; }
    setBusy(true); setMessage("");
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/workspace`,
          ...(provider === "azure" ? { scopes: "email" } : {})
        }
      });
      if (error) throw error;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر بدء تسجيل الدخول عبر هذا المزود. تحقق من إعداداته وحاول مجدداً.");
      setBusy(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const supabase = getSupabaseBrowserClient();
    if (!supabase) { setMessage("الاتصال بقاعدة البيانات غير مُعد بعد. أضف رابط Supabase والمفتاح العام في متغيرات البيئة."); return; }
    setBusy(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({ email, password, options: { data: { name: name.trim() }, emailRedirectTo: `${window.location.origin}/workspace` } });
        if (error) throw error;
        setMessage("تم إرسال طلب إنشاء الحساب. افحص بريدك لتأكيده إذا كان تأكيد البريد مفعّلاً.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        window.location.assign("/workspace");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "حدث خطأ غير متوقع. حاول مرة أخرى.");
    } finally { setBusy(false); }
  }

  async function handlePasswordReset() {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !email.trim()) { setMessage("اكتب بريدك الإلكتروني أولاً."); return; }
    setBusy(true); setMessage("");
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
      if (error) throw error;
      setMessage("إذا كان البريد مسجلاً، ستصلك رسالة لإعادة تعيين كلمة المرور.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر إرسال رسالة الاسترداد. حاول مرة أخرى.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell nx-auth-shell" dir="rtl" lang="ar">
      <div className="nx-auth-backdrop" />
      <section className="auth-card nx-auth-card">
        <Link href="/" className="auth-back"><ArrowRight size={17} /> العودة إلى NEXORA</Link>
        <div className="nx-auth-logo"><span className="nx-auth-orb nx-auth-planet" aria-hidden="true" /><b>NEXORA <i>AI</i></b></div>
        <p className="auth-kicker">YOUR CREATIVE SPACE</p>
        <h1>{mode === "login" ? "مرحباً بعودتك." : "ابدأ رحلتك."}</h1>
        <p className="auth-subtitle">{mode === "login" ? "سجّل الدخول وتابع أعمالك من حيث توقفت." : "أنشئ حساب NEXORA وابدأ ببناء أفكارك."}</p>

        <div className="nx-social-auth">
          <button type="button" onClick={() => void signInWithProvider("google")} disabled={busy}><span className="nx-provider-g">G</span><b>المتابعة باستخدام Google</b></button>
          <button type="button" onClick={() => void signInWithProvider("azure")} disabled={busy}><svg viewBox="0 0 20 20" aria-hidden="true"><path fill="#f35325" d="M1 1h8.5v8.5H1z"/><path fill="#81bc06" d="M10.5 1H19v8.5h-8.5z"/><path fill="#05a6f0" d="M1 10.5h8.5V19H1z"/><path fill="#ffba08" d="M10.5 10.5H19V19h-8.5z"/></svg><b>المتابعة باستخدام Microsoft</b></button>
          <button type="button" onClick={() => void signInWithProvider("apple")} disabled={busy}><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.7 12.8c0-2 1.6-3 1.7-3.1-.9-1.4-2.4-1.6-2.9-1.6-1.2-.1-2.3.7-2.9.7-.6 0-1.5-.7-2.5-.7-1.3 0-2.5.8-3.2 1.9-1.4 2.4-.4 5.9 1 7.8.7.9 1.4 1.9 2.4 1.9.9 0 1.3-.6 2.5-.6s1.5.6 2.5.6c1 0 1.7-.9 2.3-1.8.7-1 1-2 1-2.1-.1 0-1.9-.8-1.9-3zm-1.9-5.9c.5-.6.9-1.5.8-2.4-.8 0-1.7.5-2.3 1.1-.5.6-.9 1.4-.8 2.3.9.1 1.8-.4 2.3-1z"/></svg><b>المتابعة باستخدام Apple</b></button>
        </div>

        <div className="nx-auth-divider"><span>أو باستخدام البريد الإلكتروني</span></div>
        <div className="auth-tabs">
          <button type="button" className={mode === "login" ? "active" : ""} onClick={() => { setMode("login"); setMessage(""); }}>تسجيل الدخول</button>
          <button type="button" className={mode === "signup" ? "active" : ""} onClick={() => { setMode("signup"); setMessage(""); }}>إنشاء حساب</button>
        </div>
        <form onSubmit={handleSubmit} className="auth-form">
          {mode === "signup" && <label><span>الاسم</span><input type="text" autoComplete="name" required value={name} onChange={(event) => setName(event.target.value)} placeholder="اسمك" /></label>}
          <label><span><Mail size={15} /> البريد الإلكتروني</span><input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" /></label>
          <label><span><LockKeyhole size={15} /> كلمة المرور</span><input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={6} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="6 أحرف على الأقل" /></label>
          {mode === "login" && <button className="auth-reset" type="button" onClick={() => void handlePasswordReset()} disabled={busy}>نسيت كلمة المرور؟</button>}
          <button className="auth-submit" type="submit" disabled={busy}>{busy ? "يرجى الانتظار..." : mode === "login" ? "تسجيل الدخول" : "إنشاء الحساب"}</button>
        </form>
        {message && <p className="auth-message" role="status">{message}</p>}
        <p className="auth-status">{configured ? "تم العثور على إعداد اتصال Supabase." : "واجهة الحساب جاهزة، وينتظر تفعيل اتصال Supabase ومزوّدي الدخول."}</p>
        <p className="auth-foot">لا تشارك كلمة المرور أو مفاتيح الاسترداد مع أي شخص.</p>
      </section>
    </main>
  );
}