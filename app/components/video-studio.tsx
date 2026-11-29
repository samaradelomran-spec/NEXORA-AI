"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Clapperboard, LoaderCircle, Play } from "lucide-react";
import { getSupabaseBrowserClient } from "../../lib/supabase/client";
import { useNexoraLocale } from "../../lib/use-nexora-locale";

const words = {
 en:{loginRequired:"Sign in first to create a video.",expired:"Your session expired. Sign in again.",submitError:"Could not submit the video task.",statusError:"Could not check video status.",generic:"An error occurred.",queued:"Video submitted to the generation queue.",completeGemini:"Video generation completed with Gemini Omni.",complete:"Video generation completed. A copy was saved to your files if cloud storage is enabled.",failed:"Video generation failed.",kicker:"VIDEO GENERATION QUEUE",title:"Video & cinema studio",intro:"Describe the scene, motion, and camera style you want.",prompt:"Video description",placeholder:"Example: a cinematic night city in the rain, slow camera movement and realistic lighting...",engine:"Video engine",auto:"Auto · NEXORA CORE",duration:"Duration",autoDuration:"Automatic · engine dependent",seconds5:"5 seconds",seconds10:"10 seconds",seconds15:"15 seconds",seconds30:"30 seconds",resolution:"Target resolution",target4k:"4K (model dependent)",google4k:"4K (Google availability)",kling4k:"4K (Kling 4.0)",seedance4k:"4K (Seedance 2.5)",runwayNote:"Runway uses Seedance 2.5 by default: 720p, with 4K available when supported by the model and provider account.",realism:"Improve cinematic realism and detail",pro:"Pro feature",processing:"Video is processing...",create:"Create video",login:"Sign in",status:"Status",running:"Engine is creating the video now",waiting:"Waiting for the engine queue",minutes:"This may take several minutes.",open:"Open video in a new window",foot:"Choose fal.ai, Runway, Luma, Gemini, or Kling. Each engine has different keys and resolution capabilities; Kling 4.0 supports 4K depending on provider account credits and permissions."},
 ar:{loginRequired:"سجّل الدخول أولاً لإنشاء الفيديو.",expired:"انتهت جلسة الدخول. سجّل الدخول مجدداً.",submitError:"تعذر إرسال مهمة الفيديو.",statusError:"تعذر فحص حالة الفيديو.",generic:"حدث خطأ.",queued:"تم إرسال الفيديو إلى طابور التوليد.",completeGemini:"اكتمل إنشاء الفيديو عبر Gemini Omni.",complete:"اكتمل إنشاء الفيديو. إذا كان التخزين السحابي مفعّلاً، حُفظت نسخة في ملفاتك.",failed:"فشل إنشاء الفيديو.",kicker:"طابور توليد الفيديو",title:"استوديو الفيديو والسينما",intro:"صف المشهد والحركة وأسلوب التصوير الذي تريده.",prompt:"وصف الفيديو",placeholder:"مثال: لقطة سينمائية لمدينة ليلية تحت المطر، حركة كاميرا بطيئة وإضاءة واقعية...",engine:"محرك الفيديو",auto:"تلقائي · NEXORA CORE",duration:"المدة",autoDuration:"تلقائية حسب المحرك",seconds5:"5 ثوانٍ",seconds10:"10 ثوانٍ",seconds15:"15 ثانية",seconds30:"30 ثانية",resolution:"الدقة المستهدفة",target4k:"4K (حسب دعم النموذج)",google4k:"4K (حسب إتاحة Google)",kling4k:"4K (Kling 4.0)",seedance4k:"4K (Seedance 2.5)",runwayNote:"Runway يستخدم Seedance 2.5 افتراضياً: 720p، ويتيح خيار 4K عند دعم النموذج وحساب المزود.",realism:"تحسين الواقعية السينمائية والتفاصيل",pro:"ميزة Pro",processing:"الفيديو قيد المعالجة...",create:"إنشاء الفيديو",login:"تسجيل الدخول",status:"الحالة",running:"المحرك ينشئ الفيديو الآن",waiting:"في انتظار دور المحرك",minutes:"قد يستغرق عدة دقائق.",open:"فتح الفيديو في نافذة جديدة",foot:"اختر fal.ai أو Runway أو Luma أو Gemini أو Kling. لكل محرك مفتاح وإمكانات دقة مختلفة؛ Kling 4.0 يدعم 4K بحسب رصيد وصلاحيات حساب المزود."},
 fr:{loginRequired:"Connectez-vous pour créer une vidéo.",expired:"Votre session a expiré. Reconnectez-vous.",submitError:"Impossible d’envoyer la tâche vidéo.",statusError:"Impossible de vérifier l’état de la vidéo.",generic:"Une erreur s’est produite.",queued:"Vidéo envoyée dans la file de génération.",completeGemini:"Vidéo générée avec Gemini Omni.",complete:"Vidéo générée. Une copie a été enregistrée si le stockage cloud est activé.",failed:"La génération vidéo a échoué.",kicker:"FILE DE GÉNÉRATION VIDÉO",title:"Studio vidéo et cinéma",intro:"Décrivez la scène, le mouvement et le style de caméra souhaités.",prompt:"Description vidéo",placeholder:"Exemple : ville nocturne sous la pluie, mouvement de caméra lent et éclairage réaliste...",engine:"Moteur vidéo",auto:"Auto · NEXORA CORE",duration:"Durée",autoDuration:"Automatique · selon le moteur",seconds5:"5 secondes",seconds10:"10 secondes",seconds15:"15 secondes",seconds30:"30 secondes",resolution:"Résolution cible",target4k:"4K (selon le modèle)",google4k:"4K (disponibilité Google)",kling4k:"4K (Kling 4.0)",seedance4k:"4K (Seedance 2.5)",runwayNote:"Runway utilise Seedance 2.5 par défaut : 720p, avec 4K si le modèle et le compte fournisseur le permettent.",realism:"Améliorer le réalisme cinématographique et les détails",pro:"Fonctionnalité Pro",processing:"Vidéo en cours de traitement...",create:"Créer la vidéo",login:"Se connecter",status:"État",running:"Le moteur crée la vidéo",waiting:"En attente dans la file du moteur",minutes:"Cela peut prendre plusieurs minutes.",open:"Ouvrir la vidéo dans une nouvelle fenêtre",foot:"Choisissez fal.ai, Runway, Luma, Gemini ou Kling. Chaque moteur a ses propres clés et résolutions ; Kling 4.0 prend en charge le 4K selon les crédits et autorisations du compte fournisseur."},
 es:{loginRequired:"Inicia sesión para crear un vídeo.",expired:"Tu sesión ha caducado. Inicia sesión de nuevo.",submitError:"No se pudo enviar la tarea de vídeo.",statusError:"No se pudo comprobar el estado del vídeo.",generic:"Ocurrió un error.",queued:"Vídeo enviado a la cola de generación.",completeGemini:"Vídeo generado con Gemini Omni.",complete:"Vídeo generado. Se guardó una copia si el almacenamiento en la nube está activado.",failed:"La generación del vídeo falló.",kicker:"COLA DE GENERACIÓN DE VÍDEO",title:"Estudio de vídeo y cine",intro:"Describe la escena, el movimiento y el estilo de cámara que quieres.",prompt:"Descripción del vídeo",placeholder:"Ejemplo: ciudad nocturna bajo la lluvia, movimiento lento de cámara e iluminación realista...",engine:"Motor de vídeo",auto:"Auto · NEXORA CORE",duration:"Duración",autoDuration:"Automática · según el motor",seconds5:"5 segundos",seconds10:"10 segundos",seconds15:"15 segundos",seconds30:"30 segundos",resolution:"Resolución objetivo",target4k:"4K (según el modelo)",google4k:"4K (disponibilidad de Google)",kling4k:"4K (Kling 4.0)",seedance4k:"4K (Seedance 2.5)",runwayNote:"Runway usa Seedance 2.5 por defecto: 720p, con 4K disponible cuando el modelo y la cuenta lo admitan.",realism:"Mejorar realismo cinematográfico y detalles",pro:"Función Pro",processing:"El vídeo se está procesando...",create:"Crear vídeo",login:"Iniciar sesión",status:"Estado",running:"El motor está creando el vídeo",waiting:"Esperando en la cola del motor",minutes:"Puede tardar varios minutos.",open:"Abrir vídeo en una ventana nueva",foot:"Elige fal.ai, Runway, Luma, Gemini o Kling. Cada motor tiene claves y resoluciones distintas; Kling 4.0 admite 4K según los créditos y permisos de la cuenta."},
 de:{loginRequired:"Melde dich an, um ein Video zu erstellen.",expired:"Deine Sitzung ist abgelaufen. Bitte erneut anmelden.",submitError:"Videoauftrag konnte nicht gesendet werden.",statusError:"Videostatus konnte nicht geprüft werden.",generic:"Ein Fehler ist aufgetreten.",queued:"Video wurde in die Generierungswarteschlange gestellt.",completeGemini:"Video mit Gemini Omni erstellt.",complete:"Video erstellt. Eine Kopie wurde gespeichert, sofern Cloud-Speicher aktiviert ist.",failed:"Videogenerierung fehlgeschlagen.",kicker:"VIDEO-GENERIERUNGSWARTESCHLANGE",title:"Video- und Filmstudio",intro:"Beschreibe die gewünschte Szene, Bewegung und Kameraführung.",prompt:"Videobeschreibung",placeholder:"Beispiel: nächtliche Stadt im Regen, langsame Kamerabewegung und realistisches Licht...",engine:"Video-Engine",auto:"Auto · NEXORA CORE",duration:"Dauer",autoDuration:"Automatisch · abhängig von der Engine",seconds5:"5 Sekunden",seconds10:"10 Sekunden",seconds15:"15 Sekunden",seconds30:"30 Sekunden",resolution:"Zielauflösung",target4k:"4K (modellabhängig)",google4k:"4K (Google-Verfügbarkeit)",kling4k:"4K (Kling 4.0)",seedance4k:"4K (Seedance 2.5)",runwayNote:"Runway verwendet standardmäßig Seedance 2.5: 720p, 4K sofern Modell und Anbieter-Konto dies unterstützen.",realism:"Filmischen Realismus und Details verbessern",pro:"Pro-Funktion",processing:"Video wird verarbeitet...",create:"Video erstellen",login:"Anmelden",status:"Status",running:"Die Engine erstellt gerade das Video",waiting:"Warten auf die Engine-Warteschlange",minutes:"Dies kann mehrere Minuten dauern.",open:"Video in neuem Fenster öffnen",foot:"Wähle fal.ai, Runway, Luma, Gemini oder Kling. Jede Engine hat eigene Schlüssel und Auflösungen; Kling 4.0 unterstützt 4K je nach Guthaben und Berechtigungen des Anbieter-Kontos."}
} as const;
export default function VideoStudio() {
  const { locale } = useNexoraLocale();
  const t = words[locale];
  const [prompt, setPrompt] = useState("");
  const [isPro, setIsPro] = useState(false);
  const [realismBoost, setRealismBoost] = useState(false);
  const [resolution, setResolution] = useState("1080p");
  const [duration, setDuration] = useState("5");
  const [provider, setProvider] = useState<"fal" | "runway" | "luma" | "google" | "kling" | "auto">("auto");
  const [busy, setBusy] = useState(false);
  const [jobId, setJobId] = useState("");
  const [status, setStatus] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    void supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const { data: subscription } = await supabase.from("subscriptions").select("plan,status").maybeSingle();
      if (active) setIsPro(subscription?.plan === "pro" && ["active", "trialing"].includes(subscription?.status || ""));
    }).catch(() => undefined);
    return () => { active = false; };
  }, []);

  async function accessToken() {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return null;
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token || null;
  }

  async function createVideo() {
    if (!prompt.trim() || busy) return;
    const token = await accessToken();
    if (!token) { setNotice(t.loginRequired); return; }
    setBusy(true); setNotice(""); setVideoUrl(""); setJobId(""); setStatus("IN_QUEUE");
    try {
      const response = await fetch("/api/ai/engine", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ task: "video", prompt, resolution, provider, duration: Number(duration), realismBoost })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || t.submitError);
      setJobId(data.jobId); setStatus(data.status || "IN_QUEUE"); setNotice(t.queued);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "حدث خطأ.");
      setBusy(false); setStatus("");
    }
  }

  useEffect(() => {
    if (!jobId || videoUrl || status === "FAILED") return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      const token = await accessToken();
      if (!token) { if (active) { setNotice(t.expired); setBusy(false); } return; }
      try {
        const response = await fetch("/api/ai/video?jobId=" + encodeURIComponent(jobId), {
          headers: { Authorization: "Bearer " + token }
        });
        const data = await response.json();
        if (!active) return;
        if (!response.ok) throw new Error(data.error || t.statusError);
        setStatus(data.status);
        if (data.status === "COMPLETED" && data.videoData) {
          const bytes = Uint8Array.from(atob(data.videoData), (character) => character.charCodeAt(0));
          const blob = new Blob([bytes], { type: "video/mp4" });
          const supabase = getSupabaseBrowserClient();
          const { data: { user } } = supabase ? await supabase.auth.getUser() : { data: { user: null } };
          let playableUrl = URL.createObjectURL(blob);
          if (supabase && user) {
            const path = user.id + "/uploads/" + Date.now() + "-gemini-video.mp4";
            const { error: storageError } = await supabase.storage.from("nexora-files").upload(path, blob, { contentType: "video/mp4", upsert: false });
            if (!storageError) {
              const { data: signed } = await supabase.storage.from("nexora-files").createSignedUrl(path, 3600);
              if (signed?.signedUrl) playableUrl = signed.signedUrl;
            }
          }
          setVideoUrl(playableUrl); setBusy(false); setNotice(t.completeGemini); return;
        }
        if (data.status === "COMPLETED" && data.videoUrl) {
          let playableUrl = data.videoUrl as string;
          const supabase = getSupabaseBrowserClient();
          const downloadToken = await accessToken();
          if (supabase && downloadToken) {
            const download = await fetch("/api/ai/video/download?jobId=" + encodeURIComponent(jobId), { headers: { Authorization: "Bearer " + downloadToken } });
            if (download.ok) {
              const blob = await download.blob();
              const { data: { user } } = await supabase.auth.getUser();
              if (user) {
                const path = user.id + "/uploads/" + jobId + "-generated-video.mp4";
                const { error: storageError } = await supabase.storage.from("nexora-files").upload(path, blob, { contentType: blob.type || "video/mp4", upsert: true });
                if (!storageError) {
                  const { data: signed } = await supabase.storage.from("nexora-files").createSignedUrl(path, 3600);
                  if (signed?.signedUrl) playableUrl = signed.signedUrl;
                }
              }
            }
          }
          setVideoUrl(playableUrl); setBusy(false); setNotice(t.complete); return;
        }
        if (data.status === "FAILED") { setBusy(false); setNotice(data.error || t.failed); return; }
        timer = setTimeout(poll, 5000);
      } catch (error) {
        if (active) { setNotice(error instanceof Error ? error.message : t.statusError); setBusy(false); }
      }
    };
    timer = setTimeout(poll, 4000);
    return () => { active = false; clearTimeout(timer); };
  }, [jobId, videoUrl, status, locale]);

  return <section className="video-studio-panel">
    <div className="image-studio-head"><div><span className="section-kicker">{t.kicker}</span><h3>{t.title}</h3><p>{t.intro}</p></div><span><Clapperboard size={22} /></span></div>
    <label className="image-prompt-label">{t.prompt}<textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={5} placeholder={t.placeholder} /></label>
    <div className="video-engine-select"><label>{t.engine}<select value={provider} onChange={(e) => { const next = e.target.value as "fal" | "runway" | "luma" | "google" | "kling" | "auto"; setProvider(next); if (next === "google") setResolution("1080p"); else if (next === "runway" && resolution !== "4K") setResolution("720p"); else if (next === "fal" && resolution === "720p") setResolution("2K"); else if (next === "luma") setResolution("1080p"); }} disabled={busy}><option value="auto">{t.auto}</option><option value="fal">fal.ai</option><option value="runway">Runway</option><option value="luma">Luma Dream Machine</option><option value="google">Google Gemini Omni</option><option value="kling">Kling AI 4.0</option></select></label><label>{t.duration}<select value={duration} onChange={(e) => setDuration(e.target.value)} disabled={busy || provider === "luma" || provider === "google"}><option value="5">{provider === "google" ? t.autoDuration : t.seconds5}</option>{provider !== "luma" && provider !== "google" && <><option value="10">{t.seconds10}</option><option value="15">{t.seconds15}</option>{provider === "kling" && <option value="30">{t.seconds30}</option>}</>}</select></label></div>
    {provider === "fal" ? <label className="video-resolution-label">{t.resolution}<select value={resolution} onChange={(e) => setResolution(e.target.value)} disabled={busy}><option value="2K">2K</option><option value="4K">{t.target4k}</option><option value="1080p">1080p</option></select></label> : provider === "luma" ? <label className="video-resolution-label">الدقة المستهدفة<select value={resolution} onChange={(e) => setResolution(e.target.value)} disabled={busy}><option value="1080p">1080p</option></select></label> : provider === "google" ? <label className="video-resolution-label">الدقة المستهدفة<select value={resolution} onChange={(e) => setResolution(e.target.value)} disabled={busy}><option value="720p">720p</option><option value="1080p">1080p</option><option value="4K">{t.google4k}</option></select></label> : provider === "kling" ? <label className="video-resolution-label">الدقة المستهدفة<select value={resolution === "4K" ? "4K" : resolution === "1080p" ? "1080p" : "720p"} onChange={(e) => setResolution(e.target.value)} disabled={busy}><option value="720p">720p</option><option value="1080p">1080p</option><option value="4K">{t.kling4k}</option></select></label> : <><label className="video-resolution-label">الدقة المستهدفة<select value={resolution === "4K" ? "4K" : "720p"} onChange={(e) => setResolution(e.target.value)} disabled={busy}><option value="720p">720p</option><option value="4K">{t.seedance4k}</option></select></label><p className="video-engine-note">{t.runwayNote}</p></>}
    <label className="video-engine-note"><input type="checkbox" checked={realismBoost} onChange={(e) => setRealismBoost(e.target.checked)} disabled={!isPro || busy} /> {t.realism} {isPro ? "(Pro)" : "— " + t.pro}</label>
    <button className="image-generate-btn" onClick={() => void createVideo()} disabled={busy || !prompt.trim()}>{busy ? <LoaderCircle size={17} className="spin" /> : <Play size={17} />}{busy ? t.processing : t.create}</button>
    {notice && <p className="image-studio-notice" role="status">{notice} {notice === t.loginRequired && <Link href="/login">{t.login}</Link>}</p>}
    {busy && <div className="video-progress"><LoaderCircle size={16} className="spin" /> {t.status}: {status === "IN_PROGRESS" || status === "RUNNING" ? t.running : t.waiting} — {t.minutes}</div>}
    {videoUrl && <div className="video-result"><video src={videoUrl} controls playsInline /><a href={videoUrl} target="_blank" rel="noreferrer">{t.open}</a></div>}
    <p className="image-studio-foot">{t.foot}</p>
  </section>;
}
