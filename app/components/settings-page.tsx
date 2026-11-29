"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, CircleAlert, Database, KeyRound, RefreshCw, Server, ShieldCheck, Wallet, Cloud } from "lucide-react";

type Check = { id: string; label: string; configured: boolean; required: string[]; note: string };
type Status = {
  database: boolean;
  admin: boolean;
  providers: { id: string; name: string; configured: boolean; integrated?: boolean }[];
  payments: { stripe: boolean; tron: boolean };
  auth: { email: boolean; google: string; microsoft: string; apple: string };
  checks: Check[];
  summary: { configured: number; total: number };
  checkedAt: string;
  verification: string;
};

export default function SettingsPage() {
  const [status, setStatus] = useState<Status | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function refresh() {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/system/status", { cache: "no-store" });
      if (!response.ok) throw new Error("تعذر قراءة حالة الإعدادات.");
      setStatus(await response.json() as Status);
    } catch (err) { setError(err instanceof Error ? err.message : "حدث خطأ أثناء الفحص."); }
    finally { setLoading(false); }
  }

  useEffect(() => { void refresh(); }, []);

  const StatusIcon = ({ ok }: { ok: boolean }) => ok ? <CheckCircle2 size={16} /> : <CircleAlert size={16} />;
  const Row = ({ title, description, ok, pending = "بانتظار الإعداد" }: { title: string; description: string; ok: boolean; pending?: string }) => (
    <div className="settings-row"><div><b>{title}</b><span>{description}</span></div><strong className={ok ? "settings-ok" : "settings-pending"}><StatusIcon ok={ok} />{ok ? "الإعداد موجود" : pending}</strong></div>
  );

  return <main className="portal-shell" dir="rtl" lang="ar">
    <header className="portal-top"><Link href="/workspace" className="portal-back"><ArrowLeft size={16} /> العودة لمساحة العمل</Link><span className="portal-brand-wrap"><span className="nx-brand-mark nx-brand-globe" aria-hidden="true" /><span className="portal-brand">NEXORA <b>AI</b></span></span></header>
    <section className="portal-content">
      <div className="portal-heading"><div><span className="section-kicker">مركز التحكم</span><h1>الإعدادات وحالة الربط</h1><p>لوحة واحدة لمراجعة الحسابات ومحركات الذكاء الاصطناعي والنقاط والمدفوعات.</p></div><span className="portal-heading-icon"><Server size={25} /></span></div>
      <div className="settings-toolbar"><p>الفحص لا يعرض المفاتيح السرية ولا يرسل طلبات توليد أو دفعات مدفوعة.</p><button onClick={() => void refresh()} disabled={loading}><RefreshCw size={15} />{loading ? "جارٍ الفحص..." : "تحديث الحالة"}</button></div>
      {error && <p className="project-message">{error}</p>}
      {loading && !status ? <p className="project-empty">جارٍ فحص إعدادات الخدمات...</p> : status && <>
        <div className="admin-stat-grid"><div><Server size={18} /><strong>{status.summary.configured}/{status.summary.total}</strong><span>إعدادات موجودة</span></div><div><Database size={18} /><strong>{status.database ? "جاهز إعدادياً" : "ناقص"}</strong><span>قاعدة البيانات</span></div><div><ShieldCheck size={18} /><strong>{status.admin ? "موجود" : "ناقص"}</strong><span>إعداد المسؤول</span></div><div><Wallet size={18} /><strong>{status.payments.tron ? "موجود" : "ناقص"}</strong><span>إعداد دفع TRC20</span></div></div>
        <section className="settings-section"><h2><Database size={18} /> الحسابات وقاعدة البيانات</h2><Row title="Supabase" description="اتصال الحسابات وقاعدة البيانات والتخزين" ok={status.database} /><Row title="تسجيل البريد الإلكتروني" description="تسجيل البريد يحتاج إعداد Email Provider وSMTP داخل Supabase، ولا يمكن تأكيدهما من فحص الموقع وحده." ok={status.auth.email} pending="يتطلب تحققاً من إعدادات Supabase" /></section>
        <section className="settings-section"><h2><ShieldCheck size={18} /> تسجيل الدخول الاجتماعي</h2><p className="settings-note">فحص الموقع لا يستطيع قراءة إعدادات OAuth السرية داخل Supabase؛ لذلك لا نعرضها كأنها غير مفعّلة دون تحقق. يلزم مراجعة إعداد كل مزود ثم إجراء تسجيل دخول فعلي على نطاق المعاينة.</p><Row title="Google" description="OAuth Client ID وClient Secret وRedirect URI" ok={false} pending="غير قابل للتحقق من فحص الموقع" /><Row title="Microsoft" description="Azure App Registration وبيانات العميل ونطاق email" ok={false} pending="غير قابل للتحقق من فحص الموقع" /><Row title="Apple" description="Service ID وTeam ID وKey ID والمفتاح الخاص" ok={false} pending="غير قابل للتحقق من فحص الموقع" /></section>
        <section className="settings-section"><h2><KeyRound size={18} /> محركات الذكاء الاصطناعي</h2><div className="settings-status-grid">{status.providers.map((provider) => <div className="settings-row" key={provider.id}><div><b>{provider.name}</b><span>مفتاح API {provider.integrated ? "— التكامل البرمجي موجود" : ""}</span></div><strong className={provider.configured ? "settings-ok" : "settings-pending"}><StatusIcon ok={provider.configured} />{provider.configured ? "بيانات الإعداد موجودة" : "غير مضاف"}</strong></div>)}</div><p className="settings-note">وجود المفتاح لا يثبت أنه صالح أو أن حساب المزود يملك صلاحية النموذج. يلزم اختبار اتصال وتوليد فعلي لكل محرك.</p></section>
        <section className="settings-section"><h2><Wallet size={18} /> النقاط والدفع</h2><Row title="محفظة النقاط" description="Supabase Service Role وتطبيق ترحيلات الجداول ودوال RPC" ok={status.checks.find((item) => item.id === "credits")?.configured ?? false} /><Row title="USDT عبر TRON TRC20" description="عنوان الاستقبال وTronGrid ومفتاح المراقبة وترحيلات الدفع" ok={status.payments.tron} /><Row title="اشتراكات Stripe" description="Secret Key وWebhook Secret ومعرّف سعر Pro" ok={status.payments.stripe} /><p className="settings-note">هذه حالة وجود الإعدادات فقط؛ لا تعني أن قاعدة البيانات رُحّلت أو أن عملية الدفع اختُبرت. لا تفعّل استقبال أموال حقيقية قبل اختبار كامل.</p><div className="settings-toolbar"><Link href="/credits">فتح محفظة النقاط</Link><Link href="/pricing">الخطط والاشتراكات</Link></div></section>
        <section className="settings-section"><h2><Cloud size={18} /> متطلبات التشغيل</h2><div className="settings-row"><div><b>المهام الطويلة والفيديو</b><span>توليد الفيديو الطويل يحتاج طابور مهام وتخزيناً وتجميعاً خارج زمن طلب الصفحة</span></div><strong className="settings-pending"><CircleAlert size={16} />يتطلب اختبار إنتاج</strong></div><div className="settings-row"><div><b>اللغات الخمس</b><span>الإنجليزية والعربية والفرنسية والإسبانية والألمانية على كل الصفحات</span></div><strong className="settings-pending"><CircleAlert size={16} />الترجمة الشاملة غير مثبتة</strong></div></section>
        <p className="settings-checked">آخر فحص: {new Date(status.checkedAt).toLocaleString("ar")} · نوع الفحص: وجود إعدادات فقط</p>
      </>}
      <div className="engine-notice settings-secret-note"><KeyRound size={18} /><div><b>حافظ على أمان مفاتيحك</b><p>أضف مفاتيح الخدمات كمتغيرات بيئة سرية في Netlify أو مزود الاستضافة. لا تضعها في ملفات الواجهة أو ترسلها داخل المحادثة.</p></div></div>
    </section>
  </main>;
}
