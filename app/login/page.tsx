"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, LockKeyhole, Mail } from "lucide-react";
import { getSupabaseBrowserClient } from "../../lib/supabase/client";
import { useNexoraLocale } from "../../lib/use-nexora-locale";

type OAuthProvider = "google" | "azure" | "apple";

const copy = {
  en: {back:"Back to NEXORA",welcome:"Welcome back.",begin:"Start your journey.",loginSub:"Sign in and continue where you left off.",signupSub:"Create your NEXORA account and bring your ideas to life.",google:"Continue with Google",microsoft:"Continue with Microsoft",apple:"Continue with Apple",or:"Or continue with email",signIn:"Sign in",signUp:"Create account",name:"Name",yourName:"Your name",email:"Email address",password:"Password",passwordHint:"At least 6 characters",forgot:"Forgot password?",wait:"Please wait...",returning:"Sign in",create:"Create account",security:"Never share your password or recovery codes.",configured:"Supabase connection settings detected.",notConfigured:"Account interface is ready; Supabase and identity providers still need configuration.",noSupabase:"Sign-in is unavailable: configure Supabase first.",dbMissing:"Database connection is not configured. Add your Supabase URL and public key to environment variables.",sent:"Account request submitted. Check your email to confirm if email confirmation is enabled.",unexpected:"Something went wrong. Please try again.",emailFirst:"Enter your email address first.",resetSent:"If the email is registered, a password reset message will be sent.",resetError:"Could not send the recovery email. Please try again.",providerError:"Could not start sign-in with this provider. Check its configuration and try again."},
  ar: {back:"العودة إلى NEXORA",welcome:"مرحباً بعودتك.",begin:"ابدأ رحلتك.",loginSub:"سجّل الدخول وتابع أعمالك من حيث توقفت.",signupSub:"أنشئ حساب NEXORA وابدأ ببناء أفكارك.",google:"المتابعة باستخدام Google",microsoft:"المتابعة باستخدام Microsoft",apple:"المتابعة باستخدام Apple",or:"أو باستخدام البريد الإلكتروني",signIn:"تسجيل الدخول",signUp:"إنشاء حساب",name:"الاسم",yourName:"اسمك",email:"البريد الإلكتروني",password:"كلمة المرور",passwordHint:"6 أحرف على الأقل",forgot:"نسيت كلمة المرور؟",wait:"يرجى الانتظار...",returning:"تسجيل الدخول",create:"إنشاء الحساب",security:"لا تشارك كلمة المرور أو مفاتيح الاسترداد مع أي شخص.",configured:"تم العثور على إعداد اتصال Supabase.",notConfigured:"واجهة الحساب جاهزة، وينتظر تفعيل اتصال Supabase ومزوّدي الدخول.",noSupabase:"تسجيل الدخول غير متاح بعد: يجب إعداد Supabase أولاً.",dbMissing:"الاتصال بقاعدة البيانات غير مُعد بعد. أضف رابط Supabase والمفتاح العام في متغيرات البيئة.",sent:"تم إرسال طلب إنشاء الحساب. افحص بريدك لتأكيده إذا كان تأكيد البريد مفعّلاً.",unexpected:"حدث خطأ غير متوقع. حاول مرة أخرى.",emailFirst:"اكتب بريدك الإلكتروني أولاً.",resetSent:"إذا كان البريد مسجلاً، ستصلك رسالة لإعادة تعيين كلمة المرور.",resetError:"تعذر إرسال رسالة الاسترداد. حاول مرة أخرى.",providerError:"تعذر بدء تسجيل الدخول عبر هذا المزود. تحقق من إعداداته وحاول مجدداً."},
  fr: {back:"Retour à NEXORA",welcome:"Ravi de vous revoir.",begin:"Commencez votre parcours.",loginSub:"Connectez-vous et reprenez là où vous en étiez.",signupSub:"Créez votre compte NEXORA et donnez vie à vos idées.",google:"Continuer avec Google",microsoft:"Continuer avec Microsoft",apple:"Continuer avec Apple",or:"Ou continuer par e-mail",signIn:"Connexion",signUp:"Créer un compte",name:"Nom",yourName:"Votre nom",email:"Adresse e-mail",password:"Mot de passe",passwordHint:"Au moins 6 caractères",forgot:"Mot de passe oublié ?",wait:"Veuillez patienter...",returning:"Connexion",create:"Créer le compte",security:"Ne partagez jamais votre mot de passe ni vos codes de récupération.",configured:"Connexion Supabase détectée.",notConfigured:"L’interface est prête ; Supabase et les fournisseurs d’identité doivent encore être configurés.",noSupabase:"Connexion indisponible : configurez d’abord Supabase.",dbMissing:"La base de données n’est pas configurée. Ajoutez l’URL Supabase et la clé publique aux variables d’environnement.",sent:"Demande de création envoyée. Vérifiez votre e-mail pour confirmer si cette option est activée.",unexpected:"Une erreur est survenue. Réessayez.",emailFirst:"Saisissez d’abord votre adresse e-mail.",resetSent:"Si cette adresse existe, un e-mail de réinitialisation sera envoyé.",resetError:"Impossible d’envoyer l’e-mail de récupération. Réessayez.",providerError:"Impossible de démarrer la connexion avec ce fournisseur. Vérifiez sa configuration."},
  es: {back:"Volver a NEXORA",welcome:"Qué bueno verte de nuevo.",begin:"Comienza tu recorrido.",loginSub:"Inicia sesión y continúa donde lo dejaste.",signupSub:"Crea tu cuenta NEXORA y convierte tus ideas en realidad.",google:"Continuar con Google",microsoft:"Continuar con Microsoft",apple:"Continuar con Apple",or:"O continuar con correo electrónico",signIn:"Iniciar sesión",signUp:"Crear cuenta",name:"Nombre",yourName:"Tu nombre",email:"Correo electrónico",password:"Contraseña",passwordHint:"Al menos 6 caracteres",forgot:"¿Olvidaste tu contraseña?",wait:"Espera un momento...",returning:"Iniciar sesión",create:"Crear cuenta",security:"Nunca compartas tu contraseña ni tus códigos de recuperación.",configured:"Se detectó la configuración de conexión de Supabase.",notConfigured:"La interfaz está lista; aún falta configurar Supabase y los proveedores de identidad.",noSupabase:"El inicio de sesión no está disponible: configura Supabase primero.",dbMissing:"La base de datos no está configurada. Añade la URL de Supabase y la clave pública a las variables de entorno.",sent:"Solicitud de cuenta enviada. Revisa tu correo para confirmarla si está activada la confirmación.",unexpected:"Ocurrió un error. Inténtalo de nuevo.",emailFirst:"Introduce primero tu correo electrónico.",resetSent:"Si el correo está registrado, recibirás un mensaje para restablecer la contraseña.",resetError:"No se pudo enviar el correo de recuperación. Inténtalo de nuevo.",providerError:"No se pudo iniciar sesión con este proveedor. Revisa su configuración."},
  de: {back:"Zurück zu NEXORA",welcome:"Willkommen zurück.",begin:"Starte deine Reise.",loginSub:"Melde dich an und mache dort weiter, wo du aufgehört hast.",signupSub:"Erstelle dein NEXORA-Konto und verwirkliche deine Ideen.",google:"Weiter mit Google",microsoft:"Weiter mit Microsoft",apple:"Weiter mit Apple",or:"Oder mit E-Mail fortfahren",signIn:"Anmelden",signUp:"Konto erstellen",name:"Name",yourName:"Dein Name",email:"E-Mail-Adresse",password:"Passwort",passwordHint:"Mindestens 6 Zeichen",forgot:"Passwort vergessen?",wait:"Bitte warten...",returning:"Anmelden",create:"Konto erstellen",security:"Teile niemals dein Passwort oder deine Wiederherstellungscodes.",configured:"Supabase-Verbindungseinstellungen erkannt.",notConfigured:"Die Kontooberfläche ist bereit; Supabase und Identitätsanbieter müssen noch eingerichtet werden.",noSupabase:"Anmeldung nicht verfügbar: Richte zuerst Supabase ein.",dbMissing:"Die Datenbankverbindung ist nicht eingerichtet. Ergänze Supabase-URL und öffentlichen Schlüssel in den Umgebungsvariablen.",sent:"Kontoanfrage gesendet. Prüfe deine E-Mails zur Bestätigung, falls aktiviert.",unexpected:"Ein Fehler ist aufgetreten. Bitte versuche es erneut.",emailFirst:"Gib zuerst deine E-Mail-Adresse ein.",resetSent:"Falls die E-Mail registriert ist, erhältst du eine Nachricht zum Zurücksetzen des Passworts.",resetError:"Die Wiederherstellungs-E-Mail konnte nicht gesendet werden. Bitte erneut versuchen.",providerError:"Die Anmeldung bei diesem Anbieter konnte nicht gestartet werden. Prüfe die Konfiguration."}
} as const;

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const { locale, setLocale, isRtl: rtl } = useNexoraLocale();
  const t = copy[locale];
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const configured = Boolean(getSupabaseBrowserClient());

  async function signInWithProvider(provider: OAuthProvider) {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) { setMessage(t.noSupabase); return; }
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
      setMessage(error instanceof Error ? error.message : t.providerError);
      setBusy(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const supabase = getSupabaseBrowserClient();
    if (!supabase) { setMessage(t.dbMissing); return; }
    setBusy(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({ email, password, options: { data: { name: name.trim() }, emailRedirectTo: `${window.location.origin}/workspace` } });
        if (error) throw error;
        setMessage(t.sent);
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        window.location.assign("/workspace");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t.unexpected);
    } finally { setBusy(false); }
  }

  async function handlePasswordReset() {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !email.trim()) { setMessage(t.emailFirst); return; }
    setBusy(true); setMessage("");
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
      if (error) throw error;
      setMessage(t.resetSent);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t.resetError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell nx-auth-shell" dir={rtl ? "rtl" : "ltr"} lang={locale}>
      <div className="nx-auth-backdrop" />
      <section className="auth-card nx-auth-card">
        <Link href="/" className="auth-back"><ArrowRight size={17} /> {t.back}</Link>
        <div className="nx-auth-logo"><span className="nx-auth-orb nx-auth-planet" aria-hidden="true" /><b>NEXORA <i>AI</i></b></div>
        <div className="nx-auth-language"><label htmlFor="auth-locale">Language</label><select id="auth-locale" value={locale} onChange={e=>setLocale(e.target.value as "en" | "ar" | "fr" | "es" | "de")}><option value="en">English</option><option value="ar">العربية</option><option value="fr">Français</option><option value="es">Español</option><option value="de">Deutsch</option></select></div><p className="auth-kicker">YOUR CREATIVE SPACE</p>
        <h1>{mode === "login" ? t.welcome : t.begin}</h1>
        <p className="auth-subtitle">{mode === "login" ? t.loginSub : t.signupSub}</p>

        <div className="nx-social-auth">
          <button type="button" onClick={() => void signInWithProvider("google")} disabled={busy}><span className="nx-provider-g">G</span><b>{t.google}</b></button>
          <button type="button" onClick={() => void signInWithProvider("azure")} disabled={busy}><svg viewBox="0 0 20 20" aria-hidden="true"><path fill="#f35325" d="M1 1h8.5v8.5H1z"/><path fill="#81bc06" d="M10.5 1H19v8.5h-8.5z"/><path fill="#05a6f0" d="M1 10.5h8.5V19H1z"/><path fill="#ffba08" d="M10.5 10.5H19V19h-8.5z"/></svg><b>{t.microsoft}</b></button>
          <button type="button" onClick={() => void signInWithProvider("apple")} disabled={busy}><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.7 12.8c0-2 1.6-3 1.7-3.1-.9-1.4-2.4-1.6-2.9-1.6-1.2-.1-2.3.7-2.9.7-.6 0-1.5-.7-2.5-.7-1.3 0-2.5.8-3.2 1.9-1.4 2.4-.4 5.9 1 7.8.7.9 1.4 1.9 2.4 1.9.9 0 1.3-.6 2.5-.6s1.5.6 2.5.6c1 0 1.7-.9 2.3-1.8.7-1 1-2 1-2.1-.1 0-1.9-.8-1.9-3zm-1.9-5.9c.5-.6.9-1.5.8-2.4-.8 0-1.7.5-2.3 1.1-.5.6-.9 1.4-.8 2.3.9.1 1.8-.4 2.3-1z"/></svg><b>{t.apple}</b></button>
        </div>

        <div className="nx-auth-divider"><span>{t.or}</span></div>
        <div className="auth-tabs">
          <button type="button" className={mode === "login" ? "active" : ""} onClick={() => { setMode("login"); setMessage(""); }}>{t.signIn}</button>
          <button type="button" className={mode === "signup" ? "active" : ""} onClick={() => { setMode("signup"); setMessage(""); }}>{t.signUp}</button>
        </div>
        <form onSubmit={handleSubmit} className="auth-form">
          {mode === "signup" && <label><span>{t.name}</span><input type="text" autoComplete="name" required value={name} onChange={(event) => setName(event.target.value)} placeholder={t.yourName} /></label>}
          <label><span><Mail size={15} /> {t.email}</span><input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" /></label>
          <label><span><LockKeyhole size={15} /> {t.password}</span><input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={6} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder={t.passwordHint} /></label>
          {mode === "login" && <button className="auth-reset" type="button" onClick={() => void handlePasswordReset()} disabled={busy}>{t.forgot}</button>}
          <button className="auth-submit" type="submit" disabled={busy}>{busy ? t.wait : mode === "login" ? t.returning : t.create}</button>
        </form>
        {message && <p className="auth-message" role="status">{message}</p>}
        <p className="auth-status">{configured ? t.configured : t.notConfigured}</p>
        <p className="auth-foot">{t.security}</p>
      </section>
    </main>
  );
}