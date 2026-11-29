"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LoaderCircle, Music2, Play } from "lucide-react";
import { getSupabaseBrowserClient } from "../../lib/supabase/client";
import { useNexoraLocale } from "../../lib/use-nexora-locale";

const words = {
 en:{login:"Sign in",loginRequired:"Sign in first to create audio.",supabase:"Supabase is not configured.",createError:"Could not submit the audio task.",statusError:"Could not check audio status.",expired:"Your session expired.",musicDone:"Music generation completed.",sfxDone:"Sound effect generation completed.",failed:"Music generation failed.",generic:"An error occurred.",kicker:"MUSIC GENERATION",title:"Music & sound effects studio",intro:"Create a background score or sound clip from your description.",kind:"Audio type",music:"Music",sfx:"Sound effect",musicPrompt:"music track",sfxPrompt:"sound effect",placeholderMusic:"Example: mysterious cinematic score with a gradual build, low strings and slow drums...",placeholderSfx:"Example: an old iron door slowly opening in a dark hallway with an eerie creak...",duration:"Duration",seconds5:"5 seconds",seconds10:"10 seconds",seconds15:"15 seconds",seconds30:"30 seconds",seconds60:"60 seconds",seconds90:"90 seconds",instrumental:"Instrumental only",creating:"Creating audio...",createMusic:"Create music",createSfx:"Create sound effect",processing:"Audio is being processed by Runway...",open:"Open audio file",foot:"Uses Runway Music and Sound Effects. Requested duration affects generation cost. Do not request imitation of a specific artist or song."},
 ar:{login:"تسجيل الدخول",loginRequired:"سجّل الدخول أولاً لإنشاء الصوت.",supabase:"إعداد Supabase غير موجود بعد.",createError:"تعذر إرسال مهمة الصوت.",statusError:"تعذر فحص الموسيقى.",expired:"انتهت جلسة الدخول.",musicDone:"اكتمل إنشاء المقطع الموسيقي.",sfxDone:"اكتمل إنشاء المؤثر الصوتي.",failed:"فشل إنشاء الموسيقى.",generic:"حدث خطأ.",kicker:"توليد الموسيقى",title:"استوديو الموسيقى والمؤثرات",intro:"أنشئ موسيقى خلفية أو مقطعاً صوتياً حسب وصفك.",kind:"نوع الصوت",music:"موسيقى",sfx:"مؤثر صوتي",musicPrompt:"المقطع الموسيقي",sfxPrompt:"المؤثر الصوتي",placeholderMusic:"مثال: موسيقى سينمائية غامضة بتصاعد تدريجي، أوتار منخفضة وطبول بطيئة...",placeholderSfx:"مثال: صوت باب حديدي قديم يفتح ببطء في ممر مظلم مع صرير مخيف...",duration:"المدة",seconds5:"5 ثوانٍ",seconds10:"10 ثوانٍ",seconds15:"15 ثانية",seconds30:"30 ثانية",seconds60:"60 ثانية",seconds90:"90 ثانية",instrumental:"موسيقى بدون غناء",creating:"جارٍ إنشاء الصوت...",createMusic:"إنشاء الموسيقى",createSfx:"إنشاء المؤثر الصوتي",processing:"الموسيقى قيد المعالجة لدى Runway...",open:"فتح الملف الصوتي",foot:"يستخدم Runway Music وSound Effects. المدة المطلوبة تؤثر على تكلفة التوليد. تجنب طلب تقليد فنان أو أغنية بعينها."},
 fr:{login:"Se connecter",loginRequired:"Connectez-vous pour créer de l’audio.",supabase:"Supabase n’est pas configuré.",createError:"Impossible d’envoyer la tâche audio.",statusError:"Impossible de vérifier l’audio.",expired:"Votre session a expiré.",musicDone:"Génération musicale terminée.",sfxDone:"Génération de l’effet sonore terminée.",failed:"La génération musicale a échoué.",generic:"Une erreur s’est produite.",kicker:"GÉNÉRATION MUSICALE",title:"Studio musique et effets sonores",intro:"Créez une musique de fond ou un clip sonore à partir de votre description.",kind:"Type audio",music:"Musique",sfx:"Effet sonore",musicPrompt:"piste musicale",sfxPrompt:"effet sonore",placeholderMusic:"Exemple : musique cinématique mystérieuse, montée progressive, cordes graves et percussions lentes...",placeholderSfx:"Exemple : vieille porte en fer qui s’ouvre lentement dans un couloir sombre avec un grincement...",duration:"Durée",seconds5:"5 secondes",seconds10:"10 secondes",seconds15:"15 secondes",seconds30:"30 secondes",seconds60:"60 secondes",seconds90:"90 secondes",instrumental:"Instrumental uniquement",creating:"Création audio...",createMusic:"Créer la musique",createSfx:"Créer l’effet sonore",processing:"Audio en cours de traitement par Runway...",open:"Ouvrir le fichier audio",foot:"Utilise Runway Music et Sound Effects. La durée demandée influence le coût. Ne demandez pas l’imitation d’un artiste ou d’une chanson précise."},
 es:{login:"Iniciar sesión",loginRequired:"Inicia sesión para crear audio.",supabase:"Supabase no está configurado.",createError:"No se pudo enviar la tarea de audio.",statusError:"No se pudo comprobar el audio.",expired:"Tu sesión ha caducado.",musicDone:"La generación musical se completó.",sfxDone:"La generación del efecto de sonido se completó.",failed:"La generación de música falló.",generic:"Ocurrió un error.",kicker:"GENERACIÓN MUSICAL",title:"Estudio de música y efectos de sonido",intro:"Crea música de fondo o un clip de sonido a partir de tu descripción.",kind:"Tipo de audio",music:"Música",sfx:"Efecto de sonido",musicPrompt:"pista musical",sfxPrompt:"efecto de sonido",placeholderMusic:"Ejemplo: música cinematográfica misteriosa con aumento gradual, cuerdas graves y tambores lentos...",placeholderSfx:"Ejemplo: una vieja puerta de hierro que se abre lentamente en un pasillo oscuro con un chirrido...",duration:"Duración",seconds5:"5 segundos",seconds10:"10 segundos",seconds15:"15 segundos",seconds30:"30 segundos",seconds60:"60 segundos",seconds90:"90 segundos",instrumental:"Solo instrumental",creating:"Creando audio...",createMusic:"Crear música",createSfx:"Crear efecto de sonido",processing:"Runway está procesando el audio...",open:"Abrir archivo de audio",foot:"Utiliza Runway Music y Sound Effects. La duración solicitada afecta al coste. No solicites imitar a un artista o canción concretos."},
 de:{login:"Anmelden",loginRequired:"Melde dich an, um Audio zu erstellen.",supabase:"Supabase ist nicht eingerichtet.",createError:"Audioauftrag konnte nicht gesendet werden.",statusError:"Audiostatus konnte nicht geprüft werden.",expired:"Deine Sitzung ist abgelaufen.",musicDone:"Musikgenerierung abgeschlossen.",sfxDone:"Soundeffekt wurde erstellt.",failed:"Musikgenerierung fehlgeschlagen.",generic:"Ein Fehler ist aufgetreten.",kicker:"MUSIKGENERIERUNG",title:"Musik- und Soundeffektstudio",intro:"Erstelle Hintergrundmusik oder einen Soundclip anhand deiner Beschreibung.",kind:"Audio-Typ",music:"Musik",sfx:"Soundeffekt",musicPrompt:"Musikstück",sfxPrompt:"Soundeffekt",placeholderMusic:"Beispiel: geheimnisvolle Filmmusik mit langsamem Aufbau, tiefen Streichern und langsamen Trommeln...",placeholderSfx:"Beispiel: eine alte Eisentür öffnet sich langsam in einem dunklen Flur mit unheimlichem Quietschen...",duration:"Dauer",seconds5:"5 Sekunden",seconds10:"10 Sekunden",seconds15:"15 Sekunden",seconds30:"30 Sekunden",seconds60:"60 Sekunden",seconds90:"90 Sekunden",instrumental:"Nur instrumental",creating:"Audio wird erstellt...",createMusic:"Musik erstellen",createSfx:"Soundeffekt erstellen",processing:"Audio wird von Runway verarbeitet...",open:"Audiodatei öffnen",foot:"Verwendet Runway Music und Sound Effects. Die gewünschte Dauer beeinflusst die Generierungskosten. Fordere keine Nachahmung eines bestimmten Künstlers oder Songs an."}
} as const;
export default function MusicStudio() {
  const { locale } = useNexoraLocale();
  const t = words[locale];
  const [prompt, setPrompt] = useState("");
  const [kind, setKind] = useState<"music" | "sfx">("music");
  const [duration, setDuration] = useState("30");
  const [instrumental, setInstrumental] = useState(true);
  const [jobId, setJobId] = useState("");
  const [status, setStatus] = useState("");
  const [audioUrl, setAudioUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  async function token() {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return null;
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token || null;
  }

  async function generate() {
    if (!prompt.trim() || busy) return;
    const accessToken = await token();
    if (!accessToken) { setNotice("سجّل الدخول أولاً لإنشاء الموسيقى."); return; }
    setBusy(true); setNotice(""); setAudioUrl(""); setJobId(""); setStatus("PENDING");
    try {
      const response = await fetch("/api/ai/engine", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + accessToken },
        body: JSON.stringify({ task: "music", prompt, duration: Number(duration), instrumental, kind })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "تعذر إرسال الموسيقى.");
      setJobId(data.jobId); setNotice(kind === "music" ? "تم إرسال الموسيقى إلى Runway." : "تم إرسال المؤثر الصوتي إلى Runway.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : t.generic);
      setBusy(false); setStatus("");
    }
  }

  useEffect(() => {
    if (!jobId || audioUrl || status === "FAILED") return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      const accessToken = await token();
      if (!accessToken) { if (active) { setNotice(t.expired); setBusy(false); } return; }
      try {
        const response = await fetch("/api/ai/music?jobId=" + encodeURIComponent(jobId), { headers: { Authorization: "Bearer " + accessToken } });
        const data = await response.json();
        if (!active) return;
        if (!response.ok) throw new Error(data.error || t.statusError);
        setStatus(data.status);
        if (data.status === "COMPLETED" && data.audioUrl) {
          const playableUrl = data.audioUrl as string;
          setAudioUrl(playableUrl); setBusy(false); setNotice(kind === "music" ? t.musicDone : t.sfxDone); return;
        }
        if (data.status === "FAILED") { setBusy(false); setNotice(data.error || t.failed); return; }
        timer = setTimeout(poll, 5000);
      } catch (error) {
        if (active) { setNotice(error instanceof Error ? error.message : t.statusError); setBusy(false); }
      }
    };
    timer = setTimeout(poll, 4000);
    return () => { active = false; clearTimeout(timer); };
  }, [jobId, audioUrl, status, kind]);

  return <section className="music-studio-panel">
    <div className="image-studio-head"><div><span className="section-kicker">{t.kicker}</span><h3>{t.title}</h3><p>{t.intro}</p></div><span><Music2 size={22} /></span></div>
    <div className="music-controls"><label>{t.kind}<select value={kind} onChange={(e) => setKind(e.target.value as "music" | "sfx")} disabled={busy}><option value="music">{t.music}</option><option value="sfx">{t.sfx}</option></select></label></div>
    <label className="image-prompt-label">{kind === "music" ? t.musicPrompt : t.sfxPrompt}<textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={4} placeholder={kind === "music" ? t.placeholderMusic : t.placeholderSfx} /></label>
    <div className="music-controls"><label>{t.duration}<select value={duration} onChange={(e) => setDuration(e.target.value)} disabled={busy}>{kind === "sfx" ? <><option value="5">{t.seconds5}</option><option value="10">{t.seconds10}</option><option value="15">{t.seconds15}</option><option value="30">{t.seconds30}</option></> : <><option value="15">15 ثانية</option><option value="30">30 ثانية</option><option value="60">{t.seconds60}</option><option value="90">{t.seconds90}</option></>}</select></label>{kind === "music" && <label className="music-check"><input type="checkbox" checked={instrumental} onChange={(e) => setInstrumental(e.target.checked)} disabled={busy} /> {t.instrumental}</label>}</div>
    <button className="image-generate-btn" onClick={() => void generate()} disabled={busy || !prompt.trim()}>{busy ? <LoaderCircle size={17} className="spin" /> : <Play size={17} />}{busy ? t.creating : kind === "music" ? t.createMusic : t.createSfx}</button>
    {notice && <p className="image-studio-notice" role="status">{notice} {notice === t.loginRequired && <Link href="/login">{t.login}</Link>}</p>}
    {busy && <div className="video-progress"><LoaderCircle size={16} className="spin" /> {t.processing}</div>}
    {audioUrl && <div className="audio-result"><audio controls src={audioUrl} /><a href={audioUrl} target="_blank" rel="noreferrer">{t.open}</a></div>}
    <p className="image-studio-foot">{t.foot}</p>
  </section>;
}
