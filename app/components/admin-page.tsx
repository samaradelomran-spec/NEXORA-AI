"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, ArrowLeft, CreditCard, LoaderCircle, RefreshCw, ShieldCheck, Users, Wallet } from "lucide-react";
import { getSupabaseBrowserClient } from "../../lib/supabase/client";

type Payment = { id: string; owner_id: string; package_code: string; credits: number; usdt_amount: string; status: string; txid: string | null; created_at: string };
type SystemCheck = { id: string; label: string; configured: boolean; required: string[]; note: string };
type SystemStatus = { status: string; summary: { configured: number; total: number }; checks: SystemCheck[]; providers: { id: string; name: string; configured: boolean; integrated: boolean }[]; verification: string; checkedAt: string };
type HealthReport = { status: string; summary: { passed: number; total: number }; checks: { id: string; label: string; ok: boolean; detail: string; latencyMs: number | null }[]; checkedAt: string; note: string };
type AdminData = {
  counts: { users: number; jobs: number; completedJobs: number; activeSubscriptions: number };
  users: { id: string; email: string; displayName: string; createdAt: string; plan: string; subscriptionStatus: string }[];
  jobs: { id: string; owner_id: string; service_type: string; status: string; created_at: string }[];
  limits: { plan: string; service_type: string; daily_generation_limit: number }[];
};

export default function AdminPage() {
  const [data, setData] = useState<AdminData | null>(null);
  const [systemStatus, setSystemStatus] = useState<SystemStatus | null>(null);
  const [health, setHealth] = useState<HealthReport | null>(null);
  const [healthBusy, setHealthBusy] = useState(false);
  const [healthError, setHealthError] = useState("");
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [creditUserId, setCreditUserId] = useState("");
  const [creditAmount, setCreditAmount] = useState("100");
  const [creditMessage, setCreditMessage] = useState("");
  const [creditBusy, setCreditBusy] = useState(false);

  useEffect(() => {
    async function load() {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) { setError("إعداد Supabase غير موجود."); setLoading(false); return; }
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) { setError("سجّل الدخول بحساب المسؤول."); setLoading(false); return; }
      try {
        const response = await fetch("/api/admin/overview", { headers: { Authorization: "Bearer " + session.access_token }, cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "تعذر تحميل لوحة الإدارة.");
        setData(result as AdminData);
        const statusResponse = await fetch("/api/system/status", { cache: "no-store" });
        if (statusResponse.ok) setSystemStatus(await statusResponse.json() as SystemStatus);
        const paymentResponse = await fetch("/api/admin/payments", { headers: { Authorization: "Bearer " + session.access_token }, cache: "no-store" });
        if (paymentResponse.ok) { const paymentData = await paymentResponse.json(); setPayments(paymentData.payments || []); }
      } catch (err) { setError(err instanceof Error ? err.message : "حدث خطأ."); }
      finally { setLoading(false); }
    }
    void load();
  }, []);

  async function runHealthCheck() {
    const supabase = getSupabaseBrowserClient();
    const { data: { session } } = supabase ? await supabase.auth.getSession() : { data: { session: null } };
    if (!session?.access_token) { setHealthError("انتهت الجلسة. سجّل الدخول مجدداً."); return; }
    setHealthBusy(true); setHealthError("");
    try {
      const response = await fetch("/api/admin/health", {
        method: "POST",
        headers: { Authorization: "Bearer " + session.access_token },
        cache: "no-store"
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "تعذر فحص البنية التحتية.");
      setHealth(result as HealthReport);
    } catch (err) {
      setHealthError(err instanceof Error ? err.message : "تعذر إكمال الفحص.");
    } finally { setHealthBusy(false); }
  }

  async function adjustCredits() {
    const supabase = getSupabaseBrowserClient();
    const { data: { session } } = supabase ? await supabase.auth.getSession() : { data: { session: null } };
    if (!session?.access_token) { setCreditMessage("انتهت الجلسة. سجّل الدخول مجدداً."); return; }
    setCreditBusy(true); setCreditMessage("");
    try {
      const response = await fetch("/api/admin/credits", { method: "POST", headers: { Authorization: "Bearer " + session.access_token, "Content-Type": "application/json" }, body: JSON.stringify({ userId: creditUserId.trim(), amount: Number(creditAmount), description: "تعديل رصيد من لوحة الإدارة", idempotencyKey: crypto.randomUUID() }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "تعذر تعديل الرصيد.");
      setCreditMessage("تم تحديث الرصيد. الرصيد الجديد: " + result.balance + " نقطة.");
    } catch (err) { setCreditMessage(err instanceof Error ? err.message : "حدث خطأ."); }
    finally { setCreditBusy(false); }
  }

  return <main className="portal-shell" dir="rtl" lang="ar">
    <header className="portal-top"><Link href="/workspace" className="portal-back"><ArrowLeft size={16} /> العودة لمساحة العمل</Link><span className="portal-brand">NEXORA <b>AI</b></span></header>
    <section className="portal-content">
      <div className="portal-heading"><div><span className="section-kicker">NEXORA · PRIVATE OPERATIONS</span><h1>NEXORA MASTER CONTROL</h1><p>مركز التحكم الخاص بالمنصة: المستخدمون، المدفوعات، النقاط، محركات الذكاء الاصطناعي وحالة الخدمات.</p></div><span className="portal-heading-icon"><ShieldCheck size={25} /></span></div>
      <div className="settings-toolbar"><p>اختبار اتصال فعلي بقاعدة البيانات والجداول والتخزين، دون عرض أي مفاتيح سرية.</p><button type="button" onClick={() => void runHealthCheck()} disabled={healthBusy || loading}><RefreshCw size={15} className={healthBusy ? "spin" : ""} />{healthBusy ? "جارٍ اختبار الخدمات..." : "اختبار اتصال الخدمات"}</button></div>
      {healthError && <p className="project-message" role="alert">{healthError}</p>}
      {health && <section className="settings-section"><h2><Activity size={18} /> نتيجة اختبار البنية التحتية</h2><div className="admin-stat-grid"><div><ShieldCheck size={18} /><strong>{health.summary.passed}/{health.summary.total}</strong><span>اتصالات ناجحة</span></div><div><Activity size={18} /><strong>{health.status === "healthy" ? "سليم" : health.status === "degraded" ? "جزئي" : "غير متاح"}</strong><span>حالة الخدمات</span></div></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>الخدمة</th><th>النتيجة</th><th>التفاصيل</th><th>الزمن</th></tr></thead><tbody>{health.checks.map((check) => <tr key={check.id}><td>{check.label}</td><td>{check.ok ? "متصل" : "فشل"}</td><td>{check.detail}</td><td>{check.latencyMs === null ? "—" : check.latencyMs + " ms"}</td></tr>)}</tbody></table></div><p className="admin-note">{health.note} · آخر اختبار: {new Date(health.checkedAt).toLocaleString("ar")}</p></section>}
      {loading && <p className="project-empty"><LoaderCircle size={20} className="spin" /> جارٍ تحميل لوحة الإدارة...</p>}
      {error && <div className="engine-notice"><ShieldCheck size={18} /><div><b>تعذر فتح لوحة الإدارة</b><p>{error} لإتاحة حساب مسؤول، أضف بريده إلى NEXORA_ADMIN_EMAILS ومفتاح SUPABASE_SERVICE_ROLE_KEY إلى متغيرات الخادم فقط.</p></div></div>}
      {data && <>
        {systemStatus && <section className="settings-section"><h2><Activity size={18} /> صحة المنصة ومحركات التوليد</h2><p className="admin-note">هذه قراءة لإعدادات الخادم فقط، وليست اختبار اتصال حي أو ضماناً لنجاح التوليد. آخر فحص: {new Date(systemStatus.checkedAt).toLocaleString("ar")}</p><div className="admin-stat-grid"><div><ShieldCheck size={18} /><strong>{systemStatus.summary.configured}/{systemStatus.summary.total}</strong><span>فحوصات إعداد مكتملة</span></div><div><Activity size={18} /><strong>{systemStatus.providers.filter((item) => item.configured).length}/{systemStatus.providers.length}</strong><span>مزودات مفاتيحها ونماذجها مهيأة</span></div></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>الخدمة</th><th>الإعداد</th><th>المتطلبات / الملاحظة</th></tr></thead><tbody>{systemStatus.checks.map((check) => <tr key={check.id}><td>{check.label}</td><td>{check.configured ? "مهيأ" : "يحتاج إعداد"}</td><td>{check.note} {!check.configured && check.required.length > 0 ? " · المطلوب: " + check.required.join("، ") : ""}</td></tr>)}</tbody></table></div><h3>مزودات الذكاء الاصطناعي</h3><div className="admin-provider-grid">{systemStatus.providers.map((provider) => <div className="admin-provider-row" key={provider.id}><span>{provider.name}</span><b>{provider.configured ? "مهيأ" : "غير مهيأ"}</b></div>)}</div></section>}
        <div className="admin-stat-grid"><div><Users size={18} /><strong>{data.counts.users}</strong><span>حسابات محمّلة (حتى 100)</span></div><div><CreditCard size={18} /><strong>{data.counts.activeSubscriptions}</strong><span>اشتراكات مدفوعة نشطة</span></div><div><Activity size={18} /><strong>{data.counts.jobs}</strong><span>آخر 100 عملية</span></div><div><ShieldCheck size={18} /><strong>{data.counts.completedJobs}</strong><span>عمليات مكتملة</span></div></div>
        <section className="settings-section"><h2><Wallet size={18} /> إدارة رصيد النقاط</h2><p className="admin-note">أدخل معرّف حساب المستخدم من جدول المستخدمين، ثم أضف نقاطاً أو اخصمها. كل تعديل يُسجّل في سجل مالي.</p><div className="admin-credit-controls"><input aria-label="معرّف المستخدم" placeholder="معرّف المستخدم UUID" value={creditUserId} onChange={(event) => setCreditUserId(event.target.value)} /><input aria-label="عدد النقاط" type="number" step="1" value={creditAmount} onChange={(event) => setCreditAmount(event.target.value)} /><button type="button" className="pricing-primary" disabled={creditBusy || !creditUserId.trim() || !Number.isInteger(Number(creditAmount)) || Number(creditAmount) === 0} onClick={() => void adjustCredits()}>{creditBusy ? "جارٍ التحديث..." : "تحديث الرصيد"}</button></div>{creditMessage && <p className="project-message">{creditMessage}</p>}<div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>معرّف الحساب</th><th>البريد</th><th>الخطة</th></tr></thead><tbody>{data.users.map((account) => <tr key={account.id}><td><code>{account.id}</code></td><td>{account.email}</td><td>{account.plan}</td></tr>)}</tbody></table></div></section>
        <section className="settings-section"><h2><ShieldCheck size={18} /> حدود الاستخدام اليومية</h2><p className="admin-note">هذه الحدود الابتدائية لكل أداة؛ يمكن تعديلها في جدول plan_limits داخل Supabase.</p><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>الخطة</th><th>الأداة</th><th>الحد اليومي</th></tr></thead><tbody>{data.limits.map((limit) => <tr key={limit.plan + limit.service_type}><td>{limit.plan === "pro" ? "Pro" : "Free"}</td><td>{limit.service_type}</td><td>{limit.daily_generation_limit}</td></tr>)}</tbody></table></div></section>
        <section className="settings-section"><h2><Users size={18} /> المستخدمون</h2><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>البريد</th><th>الاسم</th><th>الخطة</th><th>الحالة</th><th>تاريخ التسجيل</th></tr></thead><tbody>{data.users.map((account) => <tr key={account.id}><td>{account.email}</td><td>{account.displayName}</td><td>{account.plan}</td><td>{account.subscriptionStatus}</td><td>{new Date(account.createdAt).toLocaleDateString("ar")}</td></tr>)}</tbody></table></div></section>
        <section className="settings-section"><h2><Activity size={18} /> آخر العمليات</h2><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>النوع</th><th>الحالة</th><th>معرّف المستخدم</th><th>التاريخ</th></tr></thead><tbody>{data.jobs.slice(0,30).map((job) => <tr key={job.id}><td>{job.service_type}</td><td>{job.status}</td><td>{job.owner_id.slice(0,8)}…</td><td>{new Date(job.created_at).toLocaleString("ar")}</td></tr>)}</tbody></table></div></section>
        <section className="settings-section"><h2><CreditCard size={18} /> مدفوعات USDT · TRC20</h2><p className="admin-note">الفواتير والتحويلات المؤكدة تلقائياً من شبكة TRON. آخر 100 فاتورة.</p><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>الباقة</th><th>المبلغ USDT</th><th>النقاط</th><th>الحالة</th><th>معرّف التحويل</th><th>التاريخ</th></tr></thead><tbody>{payments.map((payment) => <tr key={payment.id}><td>{payment.package_code}</td><td>{payment.usdt_amount}</td><td>{payment.credits.toLocaleString("en-US")}</td><td>{payment.status === "paid" ? "مدفوع ومؤكد" : payment.status === "pending" ? "بانتظار الدفع" : payment.status === "expired" ? "منتهي" : payment.status}</td><td>{payment.txid ? <a href={"https://tronscan.org/#/transaction/" + payment.txid} target="_blank" rel="noreferrer">{payment.txid.slice(0,12)}…</a> : "—"}</td><td>{new Date(payment.created_at).toLocaleString("ar")}</td></tr>)}</tbody></table></div></section>
      </>}
    </section>
  </main>;
}
