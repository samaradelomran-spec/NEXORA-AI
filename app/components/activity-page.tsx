"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Activity, ArrowLeft, CheckCircle2, Clock3, Image as ImageIcon, MessageSquare, Video } from "lucide-react";
import { getSupabaseBrowserClient } from "../../lib/supabase/client";
import { useNexoraLocale } from "../../lib/use-nexora-locale";

type Job = { id: string; service_type: string; prompt: string; status: string; created_at: string; result: Record<string, unknown> | null };


const words = {
 en:{back:"Back to workspace",kicker:"YOUR ACCOUNT ACTIVITY",title:"Activity log",intro:"Track AI operations recorded in your account.",noDb:"Database is not configured",noDbDesc:"Configure Supabase to record operations in your account.",empty:"No activity yet",emptyDesc:"Operations will appear here when you use a connected engine.",loading:"Loading activity...",done:"Completed",pending:"In progress",login:"Sign in to view your activity",assistant:"AI assistant",music:"Music generation",sound_effect:"Sound effect generation",games:"Game generation",cinema:"Film screenplay",series:"Series writing",image:"Image generation",video:"Video generation",audio:"Audio generation",web:"Website generation",game:"Game generation",error:"Could not load activity: "},
 ar:{back:"العودة لمساحة العمل",kicker:"نشاط حسابك",title:"سجل العمليات",intro:"تابع عمليات الذكاء الاصطناعي التي تم تسجيلها في حسابك.",noDb:"قاعدة البيانات غير مُعدة",noDbDesc:"يلزم إعداد Supabase لتسجيل العمليات في الحساب.",empty:"لا توجد عمليات بعد",emptyDesc:"عندما تستخدم محركاً متصلاً ستظهر عملياته هنا.",loading:"جارٍ تحميل السجل...",done:"مكتملة",pending:"قيد التنفيذ",login:"سجّل الدخول لعرض نشاطك",assistant:"المساعد الذكي",music:"إنشاء موسيقى",sound_effect:"إنشاء مؤثر صوتي",games:"إنشاء لعبة",cinema:"سيناريو فيلم",series:"كتابة مسلسل",image:"إنشاء صورة",video:"إنشاء فيديو",audio:"إنشاء صوت",web:"إنشاء موقع",game:"إنشاء لعبة",error:"تعذر تحميل سجل العمليات: "},
 fr:{back:"Retour à l’espace de travail",kicker:"ACTIVITÉ DE VOTRE COMPTE",title:"Historique",intro:"Suivez les opérations IA enregistrées dans votre compte.",noDb:"Base de données non configurée",noDbDesc:"Configurez Supabase pour enregistrer les opérations dans votre compte.",empty:"Aucune activité",emptyDesc:"Les opérations apparaîtront ici lorsque vous utiliserez un moteur connecté.",loading:"Chargement de l’activité...",done:"Terminé",pending:"En cours",login:"Connectez-vous pour voir votre activité",assistant:"Assistant IA",music:"Génération musicale",sound_effect:"Génération d’effets sonores",games:"Génération de jeu",cinema:"Scénario de film",series:"Écriture de série",image:"Génération d’image",video:"Génération vidéo",audio:"Génération audio",web:"Génération de site web",game:"Génération de jeu",error:"Impossible de charger l’activité : "},
 es:{back:"Volver al espacio de trabajo",kicker:"ACTIVIDAD DE TU CUENTA",title:"Registro de actividad",intro:"Sigue las operaciones de IA registradas en tu cuenta.",noDb:"La base de datos no está configurada",noDbDesc:"Configura Supabase para registrar operaciones en tu cuenta.",empty:"Aún no hay actividad",emptyDesc:"Las operaciones aparecerán aquí cuando uses un motor conectado.",loading:"Cargando actividad...",done:"Completado",pending:"En curso",login:"Inicia sesión para ver tu actividad",assistant:"Asistente de IA",music:"Generación de música",sound_effect:"Generación de efectos de sonido",games:"Generación de juegos",cinema:"Guion de película",series:"Escritura de series",image:"Generación de imágenes",video:"Generación de vídeo",audio:"Generación de audio",web:"Generación de sitios web",game:"Generación de juegos",error:"No se pudo cargar la actividad: "},
 de:{back:"Zurück zum Arbeitsbereich",kicker:"KONTOAKTIVITÄT",title:"Aktivitätsprotokoll",intro:"Verfolge die in deinem Konto gespeicherten KI-Vorgänge.",noDb:"Datenbank ist nicht eingerichtet",noDbDesc:"Richte Supabase ein, um Vorgänge in deinem Konto zu protokollieren.",empty:"Noch keine Aktivität",emptyDesc:"Vorgänge erscheinen hier, sobald du eine verbundene Engine verwendest.",loading:"Aktivität wird geladen...",done:"Abgeschlossen",pending:"In Bearbeitung",login:"Melde dich an, um deine Aktivität zu sehen",assistant:"KI-Assistent",music:"Musikgenerierung",sound_effect:"Soundeffekt-Generierung",games:"Spielgenerierung",cinema:"Film-Drehbuch",series:"Serienschreiben",image:"Bildgenerierung",video:"Videogenerierung",audio:"Audiogenerierung",web:"Website-Erstellung",game:"Spielgenerierung",error:"Aktivität konnte nicht geladen werden: "}
} as const;
export default function ActivityPage() {\n  const { locale, setLocale, isRtl } = useNexoraLocale();\n  const t = words[locale];
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const supabase = getSupabaseBrowserClient();

  const load = useCallback(async () => {
    if (!supabase) { setLoading(false); return; }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoading(false); return; }
    const { data, error } = await supabase.from("generation_jobs")
      .select("id,service_type,prompt,status,created_at,result")
      .order("created_at", { ascending: false }).limit(50);
    if (error) setMessage(t.error + error.message);
    else setJobs((data || []) as Job[]);
    setLoading(false);
  }, [supabase]);

  useEffect(() => { void load(); }, [load]);

  return <main className="portal-shell" dir={isRtl ? "rtl" : "ltr"} lang={locale}>
    <header className="portal-top"><label className="nx-language-select"><span>{locale.toUpperCase()}</span><select value={locale} onChange={event=>setLocale(event.target.value as "en" | "ar" | "fr" | "es" | "de")} aria-label="Language"><option value="en">English</option><option value="ar">العربية</option><option value="fr">Français</option><option value="es">Español</option><option value="de">Deutsch</option></select></label><Link href="/workspace" className="portal-back"><ArrowLeft size={16} /> {t.back}</Link><span className="portal-brand">NEXORA <b>AI</b></span></header>
    <section className="portal-content">
      <div className="portal-heading"><div><span className="section-kicker">{t.kicker}</span><h1>{t.title}</h1><p>{t.intro}</p></div><span className="portal-heading-icon"><Activity size={25} /></span></div>
      {!supabase && <div className="engine-notice"><Activity size={18} /><div><b>{t.noDb}</b><p>{t.noDbDesc}</p></div></div>}
      {supabase && !loading && jobs.length === 0 && <div className="project-empty"><Activity size={28} /><b>{t.empty}</b><span>{t.emptyDesc}</span></div>}
      {message && <p className="project-message">{message}</p>}
      {loading ? <p className="project-empty">{t.loading}</p> : jobs.length > 0 && <div className="activity-list">{jobs.map((job) => <article className="activity-item" key={job.id}><span className="activity-icon">{job.service_type === "image" ? <ImageIcon size={18} /> : job.service_type === "video" ? <Video size={18} /> : <MessageSquare size={18} />}</span><div className="activity-body"><b>{(t as Record<string, string>)[job.service_type] || job.service_type}</b><p>{job.prompt}</p><small>{new Date(job.created_at).toLocaleString(locale)}</small></div><strong className={job.status === "completed" ? "activity-done" : "activity-pending"}>{job.status === "completed" ? <CheckCircle2 size={15} /> : <Clock3 size={15} />}{job.status === "completed" ? t.done : job.status}</strong></article>)}</div>}
    </section>
  </main>;
}
