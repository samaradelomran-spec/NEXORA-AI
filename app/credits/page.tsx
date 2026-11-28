"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { ArrowLeft, Coins, History, ShieldCheck, Wallet, Copy, RefreshCw, CheckCircle2, Clock3 } from "lucide-react";
import { getSupabaseBrowserClient } from "../../lib/supabase/client";

type Transaction = { id: string; amount: number; transaction_type: string; description: string; created_at: string };
type Balance = { isAdmin: boolean; unlimited: boolean; balance: number | null; transactions: Transaction[] };
type Invoice = { id: string; package: string; credits: number; usdPrice: string; amount: string; expiresAt: string; status?: string; txid?: string };

const packages = [
  { code: "starter", name: "البداية", price: "$4", credits: "30", description: "للتجربة والاستخدام الخفيف" },
  { code: "creator", name: "المبدع", price: "$35", credits: "2,500", description: "للمشاريع المتوسطة" },
  { code: "pro", name: "المحترف", price: "$62", credits: "5,000", description: "للاستخدام المكثف" }
] as const;

export default function CreditsPage() {
  const [data, setData] = useState<Balance | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [wallet, setWallet] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const sessionToken = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    const { data: { session } } = supabase ? await supabase.auth.getSession() : { data: { session: null } };
    return session?.access_token || "";
  }, []);

  const loadBalance = useCallback(async () => {
    const token = await sessionToken();
    if (!token) { setError("سجّل الدخول لعرض رصيدك."); setLoading(false); return; }
    try {
      const response = await fetch("/api/credits/balance", { headers: { Authorization: "Bearer " + token }, cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "تعذر تحميل الرصيد.");
      setData(result as Balance); setError("");
    } catch (err) { setError(err instanceof Error ? err.message : "حدث خطأ."); }
    finally { setLoading(false); }
  }, [sessionToken]);

  useEffect(() => { void loadBalance(); }, [loadBalance]);

  const refreshInvoice = useCallback(async () => {
    if (!invoice) return;
    const token = await sessionToken();
    if (!token) return;
    try {
      const response = await fetch("/api/credits/invoice?id=" + encodeURIComponent(invoice.id), { headers: { Authorization: "Bearer " + token }, cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "تعذر تحديث حالة الفاتورة.");
      const status = result.invoice.status as string;
      setInvoice((current) => current ? { ...current, status, txid: result.invoice.txid } : current);
      if (status === "paid") { setNotice("تم تأكيد التحويل وإضافة النقاط إلى رصيدك بنجاح."); void loadBalance(); }
      else if (status === "expired") setNotice("انتهت صلاحية الفاتورة. أنشئ فاتورة جديدة إذا لم تكن قد أرسلت التحويل.");
    } catch (err) { setNotice(err instanceof Error ? err.message : "تعذر تحديث الحالة."); }
  }, [invoice, sessionToken, loadBalance]);

  useEffect(() => {
    if (!invoice || invoice.status === "paid" || invoice.status === "expired") return;
    const timer = window.setInterval(() => { void refreshInvoice(); }, 15000);
    return () => window.clearInterval(timer);
  }, [invoice?.id, invoice?.status, refreshInvoice]);

  async function createInvoice(code: string) {
    const token = await sessionToken();
    if (!token) { setNotice("سجّل الدخول قبل شراء النقاط."); return; }
    setBusy(true); setNotice(""); setInvoice(null);
    try {
      const response = await fetch("/api/credits/checkout", { method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: JSON.stringify({ package: code }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "تعذر إنشاء الفاتورة.");
      setInvoice(result.invoice as Invoice); setWallet(result.wallet); setNotice("تم إنشاء فاتورة فريدة. أرسل المبلغ المحدد تماماً على شبكة TRC20.");
    } catch (err) { setNotice(err instanceof Error ? err.message : "تعذر إنشاء الفاتورة."); }
    finally { setBusy(false); }
  }

  async function copy(value: string) {
    try { await navigator.clipboard.writeText(value); setNotice("تم النسخ."); }
    catch { setNotice("تعذر النسخ تلقائياً؛ حدّد النص وانسخه يدوياً."); }
  }

  return <main className="portal-shell" dir="rtl" lang="ar">
    <header className="portal-top"><Link href="/workspace" className="portal-back"><ArrowLeft size={16} /> العودة لمساحة العمل</Link><span className="portal-brand">NEXORA <b>AI</b></span></header>
    <section className="portal-content">
      <div className="portal-heading"><div><span className="section-kicker">رصيدك في المنصة</span><h1>النقاط والمحفظة</h1><p>اشترِ النقاط عبر USDT على شبكة TRON (TRC20)، وتابع رصيدك وسجل الحركات.</p></div><span className="portal-heading-icon"><Wallet size={25} /></span></div>
      {loading && <p className="project-empty">جارٍ تحميل الرصيد...</p>}
      {error && <div className="engine-notice"><ShieldCheck size={18} /><div><b>تعذر عرض الرصيد</b><p>{error} تأكد من تسجيل الدخول وتطبيق ترحيل الرصيد في قاعدة البيانات.</p><Link href="/login">تسجيل الدخول</Link></div></div>}
      {data && <div className="credit-balance-card"><div><span>رصيد حسابك</span><strong>{data.unlimited ? "∞" : Number(data.balance || 0).toLocaleString("en-US")}</strong><small>{data.unlimited ? "حساب مسؤول — استخدام غير محدود" : "نقطة متاحة"}</small></div><Coins size={34} /></div>}
      <section className="settings-section"><h2><Coins size={18} /> باقات النقاط</h2><p className="admin-note">الدفع الآلي عبر USDT TRC20. يجب إرسال المبلغ الدقيق الظاهر في الفاتورة، بما فيه المنازل العشرية الإضافية، لتطابق عملية التحويل.</p><div className="credits-package-grid">{packages.map((pack) => <article className="credits-package" key={pack.code}><span>{pack.name}</span><strong>{pack.credits}</strong><small>نقطة</small><b>{pack.price}</b><p>{pack.description}</p><button type="button" disabled={busy} onClick={() => void createInvoice(pack.code)}>{busy ? "جارٍ إنشاء الفاتورة..." : "شراء النقاط"}</button></article>)}</div></section>
      {invoice && <section className="settings-section" style={{borderColor:"rgba(157,119,255,.45)"}}>
        <h2><Wallet size={18} /> فاتورة الدفع #{invoice.id.slice(0,8)}</h2>
        <p className="admin-note">الشبكة: TRON (TRC20) · العملة: USDT · تنتهي: {new Date(invoice.expiresAt).toLocaleString("ar")}</p>
        <div className="admin-credit-controls"><strong>المبلغ المطلوب: {invoice.amount} USDT</strong><button type="button" onClick={() => void copy(invoice.amount)}><Copy size={15}/> نسخ المبلغ</button></div>
        <div className="admin-credit-controls"><code style={{overflowWrap:"anywhere"}}>{wallet}</code><button type="button" onClick={() => void copy(wallet)}><Copy size={15}/> نسخ عنوان المحفظة</button></div>
        <p className="admin-note">أرسل USDT عبر شبكة TRC20 فقط. لا ترسل TRX أو USDT عبر شبكة أخرى. لا تقسّم المبلغ على تحويلات متعددة.</p>
        <div className="admin-credit-controls"><span>{invoice.status === "paid" ? <><CheckCircle2 size={17}/> تم الدفع وإضافة النقاط</> : invoice.status === "expired" ? "انتهت الفاتورة" : <><Clock3 size={17}/> بانتظار تأكيد التحويل على الشبكة</>}</span><button type="button" onClick={() => void refreshInvoice()}><RefreshCw size={15}/> تحديث الحالة</button></div>
        {invoice.txid && <p className="admin-note">معرّف التحويل: <code>{invoice.txid}</code></p>}
      </section>}
      {notice && <p className="project-message" role="status">{notice}</p>}
      <section className="settings-section"><h2><History size={18} /> سجل الحركات</h2>{!data?.transactions?.length ? <p className="admin-note">لا توجد حركات رصيد مسجلة بعد.</p> : <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>العملية</th><th>التفاصيل</th><th>التاريخ</th></tr></thead><tbody>{data.transactions.map((item) => <tr key={item.id}><td className={item.amount > 0 ? "credit-positive" : "credit-negative"}>{item.amount > 0 ? "+" : ""}{item.amount.toLocaleString("en-US")}</td><td>{item.description}</td><td>{new Date(item.created_at).toLocaleString("ar")}</td></tr>)}</tbody></table></div>}</section>
      <p className="pricing-footnote">تُضاف النقاط بعد تأكيد تحويل USDT على الشبكة ومطابقة المبلغ وعنوان الاستقبال. لا تُشارك عبارة الاسترداد أو المفتاح الخاص لمحفظتك.</p>
    </section>
  </main>;
}
