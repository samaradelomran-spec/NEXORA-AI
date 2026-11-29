"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { ArrowLeft, Coins, History, ShieldCheck, Wallet, Copy, RefreshCw, CheckCircle2, Clock3 } from "lucide-react";
import { getSupabaseBrowserClient } from "../../lib/supabase/client";
import { useNexoraLocale } from "../../lib/use-nexora-locale";

type Transaction = { id: string; amount: number; transaction_type: string; description: string; created_at: string };
type Balance = { isAdmin: boolean; unlimited: boolean; balance: number | null; transactions: Transaction[] };
type Invoice = { id: string; package: string; credits: number; usdPrice: string; amount: string; expiresAt: string; status?: string; txid?: string };

const packages = [
  { code: "starter", name: "البداية", price: "$4", credits: "30", description: "للتجربة والاستخدام الخفيف" },
  { code: "creator", name: "المبدع", price: "$35", credits: "2,500", description: "للمشاريع المتوسطة" },
  { code: "pro", name: "المحترف", price: "$62", credits: "5,000", description: "للاستخدام المكثف" }
] as const;

const words = {
 en:{back:"Back to workspace",kicker:"YOUR PLATFORM BALANCE",title:"Credits & wallet",intro:"Buy credits with USDT on TRON (TRC20), and track your balance and transactions.",loading:"Loading balance...",noBalance:"Could not display balance",login:"Sign in to view your balance.",loginFirst:"Sign in before buying credits.",migration:"Make sure you are signed in and the balance migration has been applied.",balance:"Your balance",unlimited:"Admin account — unlimited usage",available:"credits available",packages:"Credit packages",packageNote:"Automatic payment via USDT TRC20. Send the exact amount shown on the invoice, including additional decimal places, so the transfer can be matched.",credits:"credits",buy:"Buy credits",creating:"Creating invoice...",invoice:"Payment invoice",network:"Network: TRON (TRC20) · Currency: USDT · Expires:",amount:"Amount due:",copyAmount:"Copy amount",copyWallet:"Copy wallet address",sendOnly:"Send USDT on TRC20 only. Do not send TRX or USDT on another network. Do not split the amount across multiple transfers.",paid:"Payment confirmed and credits added",expired:"Invoice expired",waiting:"Waiting for on-chain transfer confirmation",refresh:"Refresh status",txid:"Transaction ID:",history:"Transaction history",noHistory:"No credit transactions recorded yet.",security:"Credits are added after the USDT transfer is confirmed on-chain and the amount and receiving address match. Never share your wallet recovery phrase or private key.",saved:"Copied.",copyFail:"Could not copy automatically; select and copy the text manually.",balanceError:"Could not load balance.",genericError:"An error occurred.",invoiceUpdate:"Could not update invoice status.",invoiceCreate:"Could not create invoice.",statusUpdate:"Could not update status.",successPaid:"Transfer confirmed and credits successfully added to your balance.",invoiceExpired:"Invoice expired. Create a new invoice if you have not sent the transfer.",created:"Unique invoice created. Send the exact amount on the TRC20 network.",start:"Starting plan",starter:"Starter",starterDesc:"For trying the platform and light use",creator:"Creator",creatorDesc:"For medium-sized projects",pro:"Pro",proDesc:"For intensive use"},
 ar:{back:"العودة لمساحة العمل",kicker:"رصيدك في المنصة",title:"النقاط والمحفظة",intro:"اشترِ النقاط عبر USDT على شبكة TRON (TRC20)، وتابع رصيدك وسجل الحركات.",loading:"جارٍ تحميل الرصيد...",noBalance:"تعذر عرض الرصيد",login:"سجّل الدخول لعرض رصيدك.",loginFirst:"سجّل الدخول قبل شراء النقاط.",migration:"تأكد من تسجيل الدخول وتطبيق ترحيل الرصيد في قاعدة البيانات.",balance:"رصيد حسابك",unlimited:"حساب مسؤول — استخدام غير محدود",available:"نقطة متاحة",packages:"باقات النقاط",packageNote:"الدفع الآلي عبر USDT TRC20. يجب إرسال المبلغ الدقيق الظاهر في الفاتورة، بما فيه المنازل العشرية الإضافية، لتطابق عملية التحويل.",credits:"نقطة",buy:"شراء النقاط",creating:"جارٍ إنشاء الفاتورة...",invoice:"فاتورة الدفع",network:"الشبكة: TRON (TRC20) · العملة: USDT · تنتهي:",amount:"المبلغ المطلوب:",copyAmount:"نسخ المبلغ",copyWallet:"نسخ عنوان المحفظة",sendOnly:"أرسل USDT عبر شبكة TRC20 فقط. لا ترسل TRX أو USDT عبر شبكة أخرى. لا تقسّم المبلغ على تحويلات متعددة.",paid:"تم الدفع وإضافة النقاط",expired:"انتهت الفاتورة",waiting:"بانتظار تأكيد التحويل على الشبكة",refresh:"تحديث الحالة",txid:"معرّف التحويل:",history:"سجل الحركات",noHistory:"لا توجد حركات رصيد مسجلة بعد.",security:"تُضاف النقاط بعد تأكيد تحويل USDT على الشبكة ومطابقة المبلغ وعنوان الاستقبال. لا تُشارك عبارة الاسترداد أو المفتاح الخاص لمحفظتك.",saved:"تم النسخ.",copyFail:"تعذر النسخ تلقائياً؛ حدّد النص وانسخه يدوياً.",balanceError:"تعذر تحميل الرصيد.",genericError:"حدث خطأ.",invoiceUpdate:"تعذر تحديث حالة الفاتورة.",invoiceCreate:"تعذر إنشاء الفاتورة.",statusUpdate:"تعذر تحديث الحالة.",successPaid:"تم تأكيد التحويل وإضافة النقاط إلى رصيدك بنجاح.",invoiceExpired:"انتهت صلاحية الفاتورة. أنشئ فاتورة جديدة إذا لم تكن قد أرسلت التحويل.",created:"تم إنشاء فاتورة فريدة. أرسل المبلغ المحدد تماماً على شبكة TRC20.",start:"البداية",starter:"البداية",starterDesc:"للتجربة والاستخدام الخفيف",creator:"المبدع",creatorDesc:"للمشاريع المتوسطة",pro:"المحترف",proDesc:"للاستخدام المكثف"},
 fr:{back:"Retour à l’espace de travail",kicker:"VOTRE SOLDE",title:"Crédits et portefeuille",intro:"Achetez des crédits en USDT sur TRON (TRC20) et suivez votre solde et vos transactions.",loading:"Chargement du solde...",noBalance:"Impossible d’afficher le solde",login:"Connectez-vous pour voir votre solde.",loginFirst:"Connectez-vous avant d’acheter des crédits.",migration:"Vérifiez votre connexion et l’application de la migration du solde.",balance:"Votre solde",unlimited:"Compte administrateur — utilisation illimitée",available:"crédits disponibles",packages:"Forfaits de crédits",packageNote:"Paiement automatique en USDT TRC20. Envoyez le montant exact de la facture, y compris les décimales supplémentaires, pour permettre la correspondance.",credits:"crédits",buy:"Acheter des crédits",creating:"Création de la facture...",invoice:"Facture de paiement",network:"Réseau : TRON (TRC20) · Devise : USDT · Expire :",amount:"Montant dû :",copyAmount:"Copier le montant",copyWallet:"Copier l’adresse du portefeuille",sendOnly:"Envoyez uniquement de l’USDT sur TRC20. N’envoyez ni TRX ni USDT sur un autre réseau. Ne divisez pas le montant en plusieurs transferts.",paid:"Paiement confirmé et crédits ajoutés",expired:"Facture expirée",waiting:"En attente de confirmation sur la blockchain",refresh:"Actualiser le statut",txid:"ID de transaction :",history:"Historique des transactions",noHistory:"Aucune transaction de crédit enregistrée.",security:"Les crédits sont ajoutés après confirmation du transfert USDT et vérification du montant et de l’adresse. Ne partagez jamais votre phrase de récupération ni votre clé privée.",saved:"Copié.",copyFail:"Copie automatique impossible ; sélectionnez et copiez le texte manuellement.",balanceError:"Impossible de charger le solde.",genericError:"Une erreur s’est produite.",invoiceUpdate:"Impossible d’actualiser la facture.",invoiceCreate:"Impossible de créer la facture.",statusUpdate:"Impossible d’actualiser le statut.",successPaid:"Transfert confirmé et crédits ajoutés à votre solde.",invoiceExpired:"Facture expirée. Créez-en une nouvelle si vous n’avez pas envoyé le transfert.",created:"Facture unique créée. Envoyez le montant exact sur le réseau TRC20.",start:"Débutant",starter:"Débutant",starterDesc:"Pour découvrir la plateforme et un usage léger",creator:"Créateur",creatorDesc:"Pour les projets de taille moyenne",pro:"Professionnel",proDesc:"Pour un usage intensif"},
 es:{back:"Volver al espacio de trabajo",kicker:"TU SALDO EN LA PLATAFORMA",title:"Créditos y cartera",intro:"Compra créditos con USDT en TRON (TRC20) y consulta tu saldo y movimientos.",loading:"Cargando saldo...",noBalance:"No se pudo mostrar el saldo",login:"Inicia sesión para ver tu saldo.",loginFirst:"Inicia sesión antes de comprar créditos.",migration:"Asegúrate de iniciar sesión y aplicar la migración del saldo.",balance:"Tu saldo",unlimited:"Cuenta de administrador — uso ilimitado",available:"créditos disponibles",packages:"Paquetes de créditos",packageNote:"Pago automático con USDT TRC20. Envía el importe exacto de la factura, incluidos los decimales adicionales, para que la transferencia pueda coincidir.",credits:"créditos",buy:"Comprar créditos",creating:"Creando factura...",invoice:"Factura de pago",network:"Red: TRON (TRC20) · Moneda: USDT · Caduca:",amount:"Importe requerido:",copyAmount:"Copiar importe",copyWallet:"Copiar dirección de cartera",sendOnly:"Envía únicamente USDT por TRC20. No envíes TRX ni USDT por otra red. No dividas el importe en varias transferencias.",paid:"Pago confirmado y créditos añadidos",expired:"Factura caducada",waiting:"Esperando confirmación de la transferencia en la red",refresh:"Actualizar estado",txid:"ID de transacción:",history:"Historial de movimientos",noHistory:"Aún no hay movimientos de crédito registrados.",security:"Los créditos se añaden tras confirmar la transferencia USDT y verificar el importe y la dirección receptora. Nunca compartas tu frase de recuperación ni tu clave privada.",saved:"Copiado.",copyFail:"No se pudo copiar automáticamente; selecciona y copia el texto manualmente.",balanceError:"No se pudo cargar el saldo.",genericError:"Ocurrió un error.",invoiceUpdate:"No se pudo actualizar el estado de la factura.",invoiceCreate:"No se pudo crear la factura.",statusUpdate:"No se pudo actualizar el estado.",successPaid:"Transferencia confirmada y créditos añadidos correctamente.",invoiceExpired:"La factura ha caducado. Crea otra si no has enviado la transferencia.",created:"Factura única creada. Envía el importe exacto por la red TRC20.",start:"Inicial",starter:"Inicial",starterDesc:"Para probar la plataforma y un uso ligero",creator:"Creador",creatorDesc:"Para proyectos medianos",pro:"Profesional",proDesc:"Para uso intensivo"},
 de:{back:"Zurück zum Arbeitsbereich",kicker:"DEIN PLATTFORM-GUTHABEN",title:"Guthaben und Wallet",intro:"Kaufe Guthaben mit USDT auf TRON (TRC20) und verfolge deinen Kontostand und Transaktionen.",loading:"Guthaben wird geladen...",noBalance:"Guthaben konnte nicht angezeigt werden",login:"Melde dich an, um dein Guthaben zu sehen.",loginFirst:"Melde dich an, bevor du Guthaben kaufst.",migration:"Stelle sicher, dass du angemeldet bist und die Guthabenmigration angewendet wurde.",balance:"Dein Guthaben",unlimited:"Administratorkonto — unbegrenzte Nutzung",available:"verfügbare Credits",packages:"Guthabenpakete",packageNote:"Automatische Zahlung per USDT TRC20. Sende den exakten Rechnungsbetrag einschließlich zusätzlicher Dezimalstellen, damit die Überweisung zugeordnet werden kann.",credits:"Credits",buy:"Credits kaufen",creating:"Rechnung wird erstellt...",invoice:"Zahlungsrechnung",network:"Netzwerk: TRON (TRC20) · Währung: USDT · Läuft ab:",amount:"Fälliger Betrag:",copyAmount:"Betrag kopieren",copyWallet:"Wallet-Adresse kopieren",sendOnly:"Sende ausschließlich USDT über TRC20. Sende weder TRX noch USDT über ein anderes Netzwerk. Teile den Betrag nicht auf mehrere Überweisungen auf.",paid:"Zahlung bestätigt und Guthaben hinzugefügt",expired:"Rechnung abgelaufen",waiting:"Warte auf Bestätigung der Überweisung im Netzwerk",refresh:"Status aktualisieren",txid:"Transaktions-ID:",history:"Transaktionsverlauf",noHistory:"Noch keine Guthabenbewegungen gespeichert.",security:"Credits werden nach Bestätigung der USDT-Überweisung und Abgleich von Betrag und Empfangsadresse gutgeschrieben. Teile niemals deine Wiederherstellungsphrase oder deinen privaten Schlüssel.",saved:"Kopiert.",copyFail:"Automatisches Kopieren fehlgeschlagen; markiere und kopiere den Text manuell.",balanceError:"Guthaben konnte nicht geladen werden.",genericError:"Ein Fehler ist aufgetreten.",invoiceUpdate:"Rechnungsstatus konnte nicht aktualisiert werden.",invoiceCreate:"Rechnung konnte nicht erstellt werden.",statusUpdate:"Status konnte nicht aktualisiert werden.",successPaid:"Überweisung bestätigt und Guthaben erfolgreich hinzugefügt.",invoiceExpired:"Rechnung abgelaufen. Erstelle eine neue, falls du die Überweisung noch nicht gesendet hast.",created:"Eindeutige Rechnung erstellt. Sende den exakten Betrag über TRC20.",start:"Starter",starter:"Starter",starterDesc:"Zum Ausprobieren und für leichte Nutzung",creator:"Creator",creatorDesc:"Für mittelgroße Projekte",pro:"Profi",proDesc:"Für intensive Nutzung"}
} as const;
export default function CreditsPage() {\n  const { locale, setLocale, isRtl } = useNexoraLocale();
  const t = words[locale];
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

  return <main className="portal-shell" dir={isRtl ? "rtl" : "ltr"} lang={locale}>
    <header className="portal-top"><label className="nx-language-select"><span>{locale.toUpperCase()}</span><select value={locale} onChange={event=>setLocale(event.target.value as "en" | "ar" | "fr" | "es" | "de")} aria-label="Language"><option value="en">English</option><option value="ar">العربية</option><option value="fr">Français</option><option value="es">Español</option><option value="de">Deutsch</option></select></label><Link href="/workspace" className="portal-back"><ArrowLeft size={16} /> {t.back}</Link><span className="portal-brand">NEXORA <b>AI</b></span></header>
    <section className="portal-content">
      <div className="portal-heading"><div><span className="section-kicker">{t.kicker}</span><h1>{t.title}</h1><p>{t.intro}</p></div><span className="portal-heading-icon"><Wallet size={25} /></span></div>
      {loading && <p className="project-empty">{t.loading}</p>}
      {error && <div className="engine-notice"><ShieldCheck size={18} /><div><b>{t.noBalance}</b><p>{error} {t.migration}</p><Link href="/login">{t.login}</Link></div></div>}
      {data && <div className="credit-balance-card"><div><span>{t.balance}</span><strong>{data.unlimited ? "∞" : Number(data.balance || 0).toLocaleString("en-US")}</strong><small>{data.unlimited ? "حساب مسؤول — استخدام غير محدود" : "نقطة متاحة"}</small></div><Coins size={34} /></div>}
      <section className="settings-section"><h2><Coins size={18} /> {t.packages}</h2><p className="admin-note">{t.packageNote}</p><div className="credits-package-grid">{packages.map((pack, index) => <article className="credits-package" key={pack.code}><span>{t[["starter","creator","pro"][index] as "starter" | "creator" | "pro"]}</span><strong>{pack.credits}</strong><small>{t.credits}</small><b>{pack.price}</b><p>{t[["starterDesc","creatorDesc","proDesc"][index] as "starterDesc" | "creatorDesc" | "proDesc"]}</p><button type="button" disabled={busy} onClick={() => void createInvoice(pack.code)}>{busy ? t.creating : t.buy}</button></article>)}</div></section>
      {invoice && <section className="settings-section" style={{borderColor:"rgba(157,119,255,.45)"}}>
        <h2><Wallet size={18} /> {t.invoice} #{invoice.id.slice(0,8)}</h2>
        <p className="admin-note">الشبكة: TRON (TRC20) · العملة: USDT · تنتهي: {new Date(invoice.expiresAt).toLocaleString(locale)}</p>
        <div className="admin-credit-controls"><strong>{t.amount} {invoice.amount} USDT</strong><button type="button" onClick={() => void copy(invoice.amount)}><Copy size={15}/> {t.copyAmount}</button></div>
        <div className="admin-credit-controls"><code style={{overflowWrap:"anywhere"}}>{wallet}</code><button type="button" onClick={() => void copy(wallet)}><Copy size={15}/> {t.copyWallet}</button></div>
        <p className="admin-note">أرسل USDT عبر شبكة TRC20 فقط. لا ترسل TRX أو USDT عبر شبكة أخرى. لا تقسّم المبلغ على تحويلات متعددة.</p>
        <div className="admin-credit-controls"><span>{invoice.status === "paid" ? <><CheckCircle2 size={17}/> {t.paid}</> : invoice.status === "expired" ? t.expired : <><Clock3 size={17}/> {t.waiting}</>}</span><button type="button" onClick={() => void refreshInvoice()}><RefreshCw size={15}/> {t.refresh}</button></div>
        {invoice.txid && <p className="admin-note">معرّف التحويل: <code>{invoice.txid}</code></p>}
      </section>}
      {notice && <p className="project-message" role="status">{notice}</p>}
      <section className="settings-section"><h2><History size={18} /> {t.history}</h2>{!data?.transactions?.length ? <p className="admin-note">لا توجد حركات رصيد مسجلة بعد.</p> : <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>العملية</th><th>التفاصيل</th><th>التاريخ</th></tr></thead><tbody>{data.transactions.map((item) => <tr key={item.id}><td className={item.amount > 0 ? "credit-positive" : "credit-negative"}>{item.amount > 0 ? "+" : ""}{item.amount.toLocaleString("en-US")}</td><td>{item.description}</td><td>{new Date(item.created_at).toLocaleString(locale)}</td></tr>)}</tbody></table></div>}</section>
      <p className="pricing-footnote">{t.security}</p>
    </section>
  </main>;
}
