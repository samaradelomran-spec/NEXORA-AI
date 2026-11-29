"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, ArrowLeft, CreditCard, LoaderCircle, RefreshCw, ShieldCheck, Users, Wallet } from "lucide-react";
import { getSupabaseBrowserClient } from "../../lib/supabase/client";
import { useNexoraLocale } from "../../lib/use-nexora-locale";

type Payment = { id: string; owner_id: string; package_code: string; credits: number; usdt_amount: string; status: string; txid: string | null; created_at: string };
type SystemCheck = { id: string; label: string; configured: boolean; required: string[]; note: string };
type SystemStatus = { status: string; summary: { configured: number; total: number }; checks: SystemCheck[]; providers: { id: string; name: string; configured: boolean; integrated: boolean }[]; verification: string; checkedAt: string };
type HealthReport = { status: string; summary: { passed: number; total: number }; checks: { id: string; label: string; ok: boolean; detail: string; latencyMs: number | null }[]; checkedAt: string; note: string };
async function getAdminAccessToken(): Promise<string | null> {
  try {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return null;
    const { data, error } = await supabase.auth.getSession();
    if (error) return null;
    return data.session?.access_token ?? null;
  } catch {
    return null;
  }
}
type AdminData = {
  counts: { users: number; jobs: number; completedJobs: number; activeSubscriptions: number };
  users: { id: string; email: string; displayName: string; createdAt: string; plan: string; subscriptionStatus: string }[];
  jobs: { id: string; owner_id: string; service_type: string; status: string; created_at: string }[];
  limits: { plan: string; service_type: string; daily_generation_limit: number }[];
};

const adminWords = {
 en:{back:"Back to workspace",title:"NEXORA MASTER CONTROL",intro:"Private platform operations: users, payments, credits, AI engines, and service health.",safe:"Live checks for the database, tables, and storage without exposing secret keys.",run:"Run service checks",running:"Checking services...",health:"Infrastructure check results",connected:"Connected",failed:"Failed",healthy:"Healthy",degraded:"Degraded",unavailable:"Unavailable",loading:"Loading admin console...",openError:"Could not open admin console",configure:"To enable an admin account, add its email to NEXORA_ADMIN_EMAILS and SUPABASE_SERVICE_ROLE_KEY to server environment variables only.",platform:"Platform and generation health",configOnly:"This is a server configuration check, not a live connection test or a guarantee that generation will succeed.",configured:"Configuration checks complete",providers:"AI providers configured",users:"Loaded accounts (up to 100)",subscriptions:"Active paid subscriptions",jobs:"Latest 100 jobs",completed:"Completed jobs",credits:"Manage credits",creditHint:"Enter a user ID from the user table, then add or deduct credits. Every change is recorded in the financial ledger.",userId:"User ID",userIdHint:"User UUID",amount:"Credit amount",updating:"Updating...",update:"Update balance",accountId:"Account ID",email:"Email",plan:"Plan",limits:"Daily usage limits",limitHint:"Initial limits for each tool; adjustable in the plan_limits table in Supabase.",tool:"Tool",dailyLimit:"Daily limit",usersTitle:"Users",name:"Name",status:"Status",registered:"Registration date",recent:"Recent jobs",type:"Type",date:"Date",payments:"USDT · TRC20 payments",paymentsHint:"Invoices and transfers automatically confirmed on the TRON network. Latest 100 invoices.",package:"Package",amountUsdt:"Amount USDT",txid:"Transaction ID",paid:"Paid and confirmed",pending:"Awaiting payment",expired:"Expired",paidSubs:"Paid subscriptions",creditUpdated:"Balance updated. New balance: ",service:"Service",result:"Result",details:"Details",latency:"Latency",language:"Language"},
 ar:{back:"العودة لمساحة العمل",title:"NEXORA MASTER CONTROL",intro:"مركز التحكم الخاص بالمنصة: المستخدمون، المدفوعات، النقاط، محركات الذكاء الاصطناعي وحالة الخدمات.",safe:"اختبار اتصال فعلي بقاعدة البيانات والجداول والتخزين، دون عرض أي مفاتيح سرية.",run:"اختبار اتصال الخدمات",running:"جارٍ اختبار الخدمات...",health:"نتيجة اختبار البنية التحتية",connected:"متصل",failed:"فشل",healthy:"سليم",degraded:"جزئي",unavailable:"غير متاح",loading:"جارٍ تحميل لوحة الإدارة...",openError:"تعذر فتح لوحة الإدارة",configure:"لإتاحة حساب مسؤول، أضف بريده إلى NEXORA_ADMIN_EMAILS ومفتاح SUPABASE_SERVICE_ROLE_KEY إلى متغيرات الخادم فقط.",platform:"صحة المنصة ومحركات التوليد",configOnly:"هذه قراءة لإعدادات الخادم فقط، وليست اختبار اتصال حي أو ضماناً لنجاح التوليد.",configured:"فحوصات إعداد مكتملة",providers:"مزودات مفاتيحها ونماذجها مهيأة",users:"حسابات محمّلة (حتى 100)",subscriptions:"اشتراكات مدفوعة نشطة",jobs:"آخر 100 عملية",completed:"عمليات مكتملة",credits:"إدارة رصيد النقاط",creditHint:"أدخل معرّف حساب المستخدم من جدول المستخدمين، ثم أضف نقاطاً أو اخصمها. كل تعديل يُسجّل في سجل مالي.",userId:"معرّف المستخدم",userIdHint:"معرّف المستخدم UUID",amount:"عدد النقاط",updating:"جارٍ التحديث...",update:"تحديث الرصيد",accountId:"معرّف الحساب",email:"البريد",plan:"الخطة",limits:"حدود الاستخدام اليومية",limitHint:"هذه الحدود الابتدائية لكل أداة؛ يمكن تعديلها في جدول plan_limits داخل Supabase.",tool:"الأداة",dailyLimit:"الحد اليومي",usersTitle:"المستخدمون",name:"الاسم",status:"الحالة",registered:"تاريخ التسجيل",recent:"آخر العمليات",type:"النوع",date:"التاريخ",payments:"مدفوعات USDT · TRC20",paymentsHint:"الفواتير والتحويلات المؤكدة تلقائياً من شبكة TRON. آخر 100 فاتورة.",package:"الباقة",amountUsdt:"المبلغ USDT",txid:"معرّف التحويل",paid:"مدفوع ومؤكد",pending:"بانتظار الدفع",expired:"منتهي",paidSubs:"اشتراكات مدفوعة",creditUpdated:"تم تحديث الرصيد. الرصيد الجديد: ",service:"الخدمة",result:"النتيجة",details:"التفاصيل",latency:"الزمن",language:"اللغة"},
 fr:{back:"Retour à l’espace de travail",title:"NEXORA MASTER CONTROL",intro:"Opérations privées : utilisateurs, paiements, crédits, moteurs IA et état des services.",safe:"Tests réels de la base, des tables et du stockage sans exposer de clés secrètes.",run:"Tester les services",running:"Vérification des services...",health:"Résultats des tests d’infrastructure",connected:"Connecté",failed:"Échec",healthy:"Sain",degraded:"Partiel",unavailable:"Indisponible",loading:"Chargement de la console admin...",openError:"Impossible d’ouvrir la console admin",configure:"Ajoutez l’e-mail administrateur à NEXORA_ADMIN_EMAILS et SUPABASE_SERVICE_ROLE_KEY uniquement aux variables serveur.",platform:"Santé de la plateforme et des moteurs",configOnly:"Lecture de configuration serveur uniquement, pas un test de connexion en direct ni une garantie de génération.",configured:"Contrôles de configuration réussis",providers:"Fournisseurs IA configurés",users:"Comptes chargés (jusqu’à 100)",subscriptions:"Abonnements payants actifs",jobs:"100 dernières tâches",completed:"Tâches terminées",credits:"Gérer les crédits",creditHint:"Saisissez l’identifiant utilisateur puis ajoutez ou déduisez des crédits. Chaque modification est inscrite au registre financier.",userId:"ID utilisateur",userIdHint:"UUID utilisateur",amount:"Montant des crédits",updating:"Mise à jour...",update:"Mettre à jour le solde",accountId:"ID du compte",email:"E-mail",plan:"Offre",limits:"Limites quotidiennes",limitHint:"Limites initiales par outil, modifiables dans plan_limits sur Supabase.",tool:"Outil",dailyLimit:"Limite quotidienne",usersTitle:"Utilisateurs",name:"Nom",status:"Statut",registered:"Date d’inscription",recent:"Tâches récentes",type:"Type",date:"Date",payments:"Paiements USDT · TRC20",paymentsHint:"Factures et transferts confirmés sur le réseau TRON. 100 dernières factures.",package:"Forfait",amountUsdt:"Montant USDT",txid:"ID de transaction",paid:"Payé et confirmé",pending:"En attente de paiement",expired:"Expiré",paidSubs:"Abonnements payants",creditUpdated:"Solde mis à jour. Nouveau solde : ",service:"Service",result:"Résultat",details:"Détails",latency:"Latence",language:"Langue"},
 es:{back:"Volver al espacio de trabajo",title:"NEXORA MASTER CONTROL",intro:"Operaciones privadas: usuarios, pagos, créditos, motores de IA y estado de servicios.",safe:"Pruebas reales de base de datos, tablas y almacenamiento sin exponer claves secretas.",run:"Probar servicios",running:"Comprobando servicios...",health:"Resultados de infraestructura",connected:"Conectado",failed:"Error",healthy:"Correcto",degraded:"Parcial",unavailable:"No disponible",loading:"Cargando panel de administración...",openError:"No se pudo abrir el panel de administración",configure:"Añade el correo de administrador a NEXORA_ADMIN_EMAILS y SUPABASE_SERVICE_ROLE_KEY solo a las variables del servidor.",platform:"Estado de la plataforma y motores",configOnly:"Solo lectura de configuración del servidor; no es una prueba de conexión en vivo ni garantiza la generación.",configured:"Comprobaciones de configuración completas",providers:"Proveedores de IA configurados",users:"Cuentas cargadas (hasta 100)",subscriptions:"Suscripciones de pago activas",jobs:"Últimos 100 trabajos",completed:"Trabajos completados",credits:"Gestionar créditos",creditHint:"Introduce el ID del usuario y añade o descuenta créditos. Cada cambio se registra en el libro financiero.",userId:"ID de usuario",userIdHint:"UUID de usuario",amount:"Cantidad de créditos",updating:"Actualizando...",update:"Actualizar saldo",accountId:"ID de cuenta",email:"Correo",plan:"Plan",limits:"Límites diarios",limitHint:"Límites iniciales por herramienta; editables en plan_limits de Supabase.",tool:"Herramienta",dailyLimit:"Límite diario",usersTitle:"Usuarios",name:"Nombre",status:"Estado",registered:"Fecha de registro",recent:"Trabajos recientes",type:"Tipo",date:"Fecha",payments:"Pagos USDT · TRC20",paymentsHint:"Facturas y transferencias confirmadas automáticamente en TRON. Últimas 100 facturas.",package:"Paquete",amountUsdt:"Importe USDT",txid:"ID de transacción",paid:"Pagado y confirmado",pending:"Pendiente de pago",expired:"Caducado",paidSubs:"Suscripciones de pago",creditUpdated:"Saldo actualizado. Nuevo saldo: ",service:"Servicio",result:"Resultado",details:"Detalles",latency:"Latencia",language:"Idioma"},
 de:{back:"Zurück zum Arbeitsbereich",title:"NEXORA MASTER CONTROL",intro:"Private Plattformverwaltung: Nutzer, Zahlungen, Guthaben, KI-Engines und Dienststatus.",safe:"Echte Prüfungen von Datenbank, Tabellen und Speicher ohne Offenlegung geheimer Schlüssel.",run:"Dienste prüfen",running:"Dienste werden geprüft...",health:"Ergebnisse der Infrastrukturprüfung",connected:"Verbunden",failed:"Fehlgeschlagen",healthy:"Gesund",degraded:"Teilweise",unavailable:"Nicht verfügbar",loading:"Admin-Konsole wird geladen...",openError:"Admin-Konsole konnte nicht geöffnet werden",configure:"Füge die Admin-E-Mail zu NEXORA_ADMIN_EMAILS und SUPABASE_SERVICE_ROLE_KEY ausschließlich zu den Server-Umgebungsvariablen hinzu.",platform:"Plattform- und Engine-Status",configOnly:"Nur Server-Konfigurationsdaten, kein Live-Verbindungstest und keine Garantie für erfolgreiche Generierung.",configured:"Konfigurationsprüfungen abgeschlossen",providers:"KI-Anbieter konfiguriert",users:"Geladene Konten (bis zu 100)",subscriptions:"Aktive bezahlte Abos",jobs:"Letzte 100 Aufträge",completed:"Abgeschlossene Aufträge",credits:"Guthaben verwalten",creditHint:"Gib eine Nutzer-ID ein und füge Guthaben hinzu oder ziehe es ab. Jede Änderung wird im Finanzjournal erfasst.",userId:"Nutzer-ID",userIdHint:"Nutzer-UUID",amount:"Guthabenbetrag",updating:"Wird aktualisiert...",update:"Guthaben aktualisieren",accountId:"Konto-ID",email:"E-Mail",plan:"Tarif",limits:"Tägliche Nutzungslimits",limitHint:"Anfängliche Limits je Tool; in plan_limits in Supabase änderbar.",tool:"Tool",dailyLimit:"Tageslimit",usersTitle:"Nutzer",name:"Name",status:"Status",registered:"Registrierungsdatum",recent:"Letzte Aufträge",type:"Typ",date:"Datum",payments:"USDT-Zahlungen · TRC20",paymentsHint:"Rechnungen und auf TRON bestätigte Überweisungen. Letzte 100 Rechnungen.",package:"Paket",amountUsdt:"Betrag USDT",txid:"Transaktions-ID",paid:"Bezahlt und bestätigt",pending:"Zahlung ausstehend",expired:"Abgelaufen",paidSubs:"Bezahlte Abos",creditUpdated:"Guthaben aktualisiert. Neuer Stand: ",service:"Dienst",result:"Ergebnis",details:"Details",latency:"Latenz",language:"Sprache"}
} as const;
export default function AdminPage() {
  const { locale, setLocale, isRtl } = useNexoraLocale();
  const t = adminWords[locale];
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
      try {
        const accessToken = await getAdminAccessToken();
        if (!accessToken) { setError("تعذر التحقق من الجلسة. سجّل الدخول مجدداً."); return; }
        const response = await fetch("/api/admin/overview", { headers: { Authorization: "Bearer " + accessToken }, cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "تعذر تحميل لوحة الإدارة.");
        setData(result as AdminData);
        const statusResponse = await fetch("/api/system/status", { cache: "no-store" });
        if (statusResponse.ok) setSystemStatus(await statusResponse.json() as SystemStatus);
        const paymentResponse = await fetch("/api/admin/payments", { headers: { Authorization: "Bearer " + accessToken }, cache: "no-store" });
        if (paymentResponse.ok) { const paymentData = await paymentResponse.json(); setPayments(paymentData.payments || []); }
      } catch (err) { setError(err instanceof Error ? err.message : "حدث خطأ."); }
      finally { setLoading(false); }
    }
    void load();
  }, []);

  async function runHealthCheck() {
    const accessToken = await getAdminAccessToken();
    if (!accessToken) { setHealthError("انتهت الجلسة أو تعذر التحقق منها. سجّل الدخول مجدداً."); return; }
    setHealthBusy(true); setHealthError("");
    try {
      const response = await fetch("/api/admin/health", {
        method: "POST",
        headers: { Authorization: "Bearer " + accessToken },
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
    const accessToken = await getAdminAccessToken();
    if (!accessToken) { setCreditMessage("انتهت الجلسة أو تعذر التحقق منها. سجّل الدخول مجدداً."); return; }
    setCreditBusy(true); setCreditMessage("");
    try {
      const response = await fetch("/api/admin/credits", { method: "POST", headers: { Authorization: "Bearer " + accessToken, "Content-Type": "application/json" }, body: JSON.stringify({ userId: creditUserId.trim(), amount: Number(creditAmount), description: "تعديل رصيد من لوحة الإدارة", idempotencyKey: crypto.randomUUID() }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "تعذر تعديل الرصيد.");
      setCreditMessage("تم تحديث الرصيد. الرصيد الجديد: " + result.balance + " نقطة.");
    } catch (err) { setCreditMessage(err instanceof Error ? err.message : "حدث خطأ."); }
    finally { setCreditBusy(false); }
  }

  return <main className="portal-shell" dir={isRtl ? "rtl" : "ltr"} lang={locale}>
    <header className="portal-top"><label className="nx-language-select"><span>{locale.toUpperCase()}</span><select value={locale} onChange={event=>setLocale(event.target.value as "en" | "ar" | "fr" | "es" | "de")} aria-label={t.language}><option value="en">English</option><option value="ar">العربية</option><option value="fr">Français</option><option value="es">Español</option><option value="de">Deutsch</option></select></label><Link href="/workspace" className="portal-back"><ArrowLeft size={16} /> {t.back}</Link><span className="portal-brand">NEXORA <b>AI</b></span></header>
    <section className="portal-content">
      <div className="portal-heading"><div><span className="section-kicker">NEXORA · PRIVATE OPERATIONS</span><h1>NEXORA MASTER CONTROL</h1><p>{t.intro}</p></div><span className="portal-heading-icon"><ShieldCheck size={25} /></span></div>
      <div className="settings-toolbar"><p>{t.safe}</p><button type="button" onClick={() => void runHealthCheck()} disabled={healthBusy || loading}><RefreshCw size={15} className={healthBusy ? "spin" : ""} />{healthBusy ? "{t.running}" : "{t.run}"}</button></div>
      {healthError && <p className="project-message" role="alert">{healthError}</p>}
      {health && <section className="settings-section"><h2><Activity size={18} /> {t.health}</h2><div className="admin-stat-grid"><div><ShieldCheck size={18} /><strong>{health.summary.passed}/{health.summary.total}</strong><span>{t.connected}</span></div><div><Activity size={18} /><strong>{health.status === "healthy" ? t.healthy : health.status === "degraded" ? t.degraded : t.unavailable}</strong><span>حالة الخدمات</span></div></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{t.service}</th><th>{t.result}</th><th>{t.details}</th><th>{t.latency}</th></tr></thead><tbody>{health.checks.map((check) => <tr key={check.id}><td>{check.label}</td><td>{check.ok ? t.connected : t.failed}</td><td>{check.detail}</td><td>{check.latencyMs === null ? "—" : check.latencyMs + " ms"}</td></tr>)}</tbody></table></div><p className="admin-note">{health.note} · آخر اختبار: {new Date(health.checkedAt).toLocaleString(locale)}</p></section>}
      {loading && <p className="project-empty"><LoaderCircle size={20} className="spin" /> {t.loading}</p>}
      {error && <div className="engine-notice"><ShieldCheck size={18} /><div><b>{t.openError}</b><p>{error} {t.configure}</p></div></div>}
      {data && <>
        {systemStatus && <section className="settings-section"><h2><Activity size={18} /> {t.platform}</h2><p className="admin-note">{t.configOnly} · {new Date(systemStatus.checkedAt).toLocaleString("ar")}</p><div className="admin-stat-grid"><div><ShieldCheck size={18} /><strong>{systemStatus.summary.configured}/{systemStatus.summary.total}</strong><span>{t.configured}</span></div><div><Activity size={18} /><strong>{systemStatus.providers.filter((item) => item.configured).length}/{systemStatus.providers.length}</strong><span>{t.providers}</span></div></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>الخدمة</th><th>الإعداد</th><th>المتطلبات / الملاحظة</th></tr></thead><tbody>{systemStatus.checks.map((check) => <tr key={check.id}><td>{check.label}</td><td>{check.configured ? "مهيأ" : "يحتاج إعداد"}</td><td>{check.note} {!check.configured && check.required.length > 0 ? " · المطلوب: " + check.required.join("، ") : ""}</td></tr>)}</tbody></table></div><h3>مزودات الذكاء الاصطناعي</h3><div className="admin-provider-grid">{systemStatus.providers.map((provider) => <div className="admin-provider-row" key={provider.id}><span>{provider.name}</span><b>{provider.configured ? "مهيأ" : "غير مهيأ"}</b></div>)}</div></section>}
        <div className="admin-stat-grid"><div><Users size={18} /><strong>{data.counts.users}</strong><span>{t.users}</span></div><div><CreditCard size={18} /><strong>{data.counts.activeSubscriptions}</strong><span>{t.subscriptions}</span></div><div><Activity size={18} /><strong>{data.counts.jobs}</strong><span>{t.jobs}</span></div><div><ShieldCheck size={18} /><strong>{data.counts.completedJobs}</strong><span>{t.completed}</span></div></div>
        <section className="settings-section"><h2><Wallet size={18} /> {t.credits}</h2><p className="admin-note">{t.creditHint}</p><div className="admin-credit-controls"><input aria-label={t.userId} placeholder={t.userIdHint} value={creditUserId} onChange={(event) => setCreditUserId(event.target.value)} /><input aria-label={t.amount} type="number" step="1" value={creditAmount} onChange={(event) => setCreditAmount(event.target.value)} /><button type="button" className="pricing-primary" disabled={creditBusy || !creditUserId.trim() || !Number.isInteger(Number(creditAmount)) || Number(creditAmount) === 0} onClick={() => void adjustCredits()}>{creditBusy ? "{t.updating}" : "تحديث الرصيد"}</button></div>{creditMessage && <p className="project-message">{creditMessage}</p>}<div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{t.accountId}</th><th>{t.email}</th><th>{t.plan}</th></tr></thead><tbody>{data.users.map((account) => <tr key={account.id}><td><code>{account.id}</code></td><td>{account.email}</td><td>{account.plan}</td></tr>)}</tbody></table></div></section>
        <section className="settings-section"><h2><ShieldCheck size={18} /> {t.limits}</h2><p className="admin-note">{t.limitHint}</p><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{t.plan}</th><th>{t.tool}</th><th>{t.dailyLimit}</th></tr></thead><tbody>{data.limits.map((limit) => <tr key={limit.plan + limit.service_type}><td>{limit.plan === "pro" ? "Pro" : "Free"}</td><td>{limit.service_type}</td><td>{limit.daily_generation_limit}</td></tr>)}</tbody></table></div></section>
        <section className="settings-section"><h2><Users size={18} /> {t.usersTitle}</h2><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{t.email}</th><th>{t.name}</th><th>{t.plan}</th><th>{t.status}</th><th>{t.registered}</th></tr></thead><tbody>{data.users.map((account) => <tr key={account.id}><td>{account.email}</td><td>{account.displayName}</td><td>{account.plan}</td><td>{account.subscriptionStatus}</td><td>{new Date(account.createdAt).toLocaleDateString(locale)}</td></tr>)}</tbody></table></div></section>
        <section className="settings-section"><h2><Activity size={18} /> {t.recent}</h2><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{t.type}</th><th>{t.status}</th><th>{t.userId}</th><th>{t.date}</th></tr></thead><tbody>{data.jobs.slice(0,30).map((job) => <tr key={job.id}><td>{job.service_type}</td><td>{job.status}</td><td>{job.owner_id.slice(0,8)}…</td><td>{new Date(job.created_at).toLocaleString(locale)}</td></tr>)}</tbody></table></div></section>
        <section className="settings-section"><h2><CreditCard size={18} /> {t.payments}</h2><p className="admin-note">{t.paymentsHint}</p><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{t.package}</th><th>{t.amountUsdt}</th><th>{t.credits}</th><th>{t.status}</th><th>{t.txid}</th><th>{t.date}</th></tr></thead><tbody>{payments.map((payment) => <tr key={payment.id}><td>{payment.package_code}</td><td>{payment.usdt_amount}</td><td>{payment.credits.toLocaleString("en-US")}</td><td>{payment.status === "paid" ? t.paid : payment.status === "pending" ? t.pending : payment.status === "expired" ? t.expired : payment.status}</td><td>{payment.txid ? <a href={"https://tronscan.org/#/transaction/" + payment.txid} target="_blank" rel="noreferrer">{payment.txid.slice(0,12)}…</a> : "—"}</td><td>{new Date(payment.created_at).toLocaleString(locale)}</td></tr>)}</tbody></table></div></section>
      </>}
    </section>
  </main>;
}
