"use client";

import { useState } from "react";
import Link from "next/link";
import { AudioLines, Download, LoaderCircle, Mic2 } from "lucide-react";
import { getSupabaseBrowserClient } from "../../lib/supabase/client";
import MusicStudio from "./music-studio";
import { useNexoraLocale } from "../../lib/use-nexora-locale";

const words = {
 en:{supabase:"Supabase is not configured.",loginAudio:"Sign in first to create audio.",loginTranscribe:"Sign in first to transcribe audio.",createError:"Could not create audio.",cloudMissing:"Audio was created, but cloud storage is not configured.",saved:"Audio created and saved to cloud storage. This is AI-generated audio.",transcribeError:"Could not transcribe the file.",transcribed:"Transcription completed successfully.",assembly:"Task submitted to AssemblyAI. Waiting for the result...",pollError:"Could not check the transcription task.",failed:"Transcription failed.",still:"The task is still processing. Reopen activity later to check the result.",genericAudio:"An error occurred while creating audio.",genericTranscribe:"An error occurred while transcribing the file.",kicker:"TEXT TO SPEECH",title:"Audio & voice studio",intro:"Write the text you want to turn into a voiceover.",engine:"Voice engine",auto:"Auto · NEXORA CORE",voice:"Voice",text:"Voiceover text",placeholder:"Write your text in Arabic or another language...",generating:"Generating audio...",create:"Create voiceover",login:"Sign in",download:"Download audio file",foot:"Works with ElevenLabs or Gemini TTS when the required keys are configured. Voices are AI-generated; tone and language vary by model and voice.",transcribeKicker:"SPEECH TO TEXT",transcribeTitle:"Audio & video transcription",transcribeIntro:"Upload an audio or video recording to extract its spoken words.",transcribeEngine:"Transcription engine",file:"Audio or video file",transcribing:"Transcribing file...",transcribe:"Transcribe to text",transcript:"Extracted transcript",maxFile:"Maximum upload size: 25 MB. Deepgram or AssemblyAI may charge based on file length and account plan."},
 ar:{supabase:"إعداد Supabase غير موجود بعد.",loginAudio:"سجّل الدخول أولاً لإنشاء الصوت.",loginTranscribe:"سجّل الدخول أولاً لتفريغ الصوت.",createError:"تعذر إنشاء الصوت.",cloudMissing:"تم إنشاء الصوت، لكن التخزين السحابي لم يُفعّل بعد.",saved:"تم إنشاء الصوت وحفظ نسخة منه سحابياً. هذا صوت مولّد بالذكاء الاصطناعي.",transcribeError:"تعذر تفريغ الملف.",transcribed:"اكتمل تفريغ الملف بنجاح.",assembly:"أُرسلت المهمة إلى AssemblyAI، جارٍ انتظار النتيجة...",pollError:"تعذر فحص مهمة التفريغ.",failed:"فشل تفريغ الملف.",still:"ما زالت المهمة قيد المعالجة. أعد فتح النشاط لاحقاً للتحقق من النتيجة.",genericAudio:"حدث خطأ أثناء إنشاء الصوت.",genericTranscribe:"حدث خطأ أثناء تفريغ الملف.",kicker:"تحويل النص إلى صوت",title:"استوديو الصوت والتعليق",intro:"اكتب النص الذي تريد تحويله إلى تعليق صوتي.",engine:"محرك الصوت",auto:"تلقائي · NEXORA CORE",voice:"الصوت",text:"النص الصوتي",placeholder:"اكتب النص بالعربية أو اللغة التي تريدها...",generating:"جارٍ إنشاء الصوت...",create:"إنشاء التعليق الصوتي",login:"تسجيل الدخول",download:"تنزيل الملف الصوتي",foot:"يعمل عبر ElevenLabs أو Gemini TTS عند ربط المفاتيح اللازمة. الأصوات مولّدة بالذكاء الاصطناعي، وتختلف النبرة واللغات بحسب النموذج والصوت المختار.",transcribeKicker:"تحويل الكلام إلى نص",transcribeTitle:"تفريغ الصوت والفيديو",transcribeIntro:"ارفع تسجيلاً صوتياً أو فيديو لاستخراج الكلام المكتوب.",transcribeEngine:"محرك التفريغ",file:"ملف صوت أو فيديو",transcribing:"جارٍ تفريغ الملف...",transcribe:"تفريغ إلى نص",transcript:"النص المستخرج",maxFile:"الحد الأقصى للرفع 25 ميغابايت. قد تُحتسب رسوم لدى Deepgram أو AssemblyAI حسب طول الملف وخطة حسابك."},
 fr:{supabase:"Supabase n’est pas configuré.",loginAudio:"Connectez-vous pour créer un fichier audio.",loginTranscribe:"Connectez-vous pour transcrire l’audio.",createError:"Impossible de créer l’audio.",cloudMissing:"Audio créé, mais le stockage cloud n’est pas configuré.",saved:"Audio créé et enregistré dans le cloud. Il s’agit d’un audio généré par IA.",transcribeError:"Impossible de transcrire le fichier.",transcribed:"Transcription terminée.",assembly:"Tâche envoyée à AssemblyAI. En attente du résultat...",pollError:"Impossible de vérifier la tâche de transcription.",failed:"Échec de la transcription.",still:"La tâche est toujours en cours. Consultez l’activité plus tard.",genericAudio:"Une erreur s’est produite lors de la création audio.",genericTranscribe:"Une erreur s’est produite pendant la transcription.",kicker:"SYNTHÈSE VOCALE",title:"Studio audio et voix",intro:"Écrivez le texte à convertir en voix off.",engine:"Moteur vocal",auto:"Auto · NEXORA CORE",voice:"Voix",text:"Texte de la voix off",placeholder:"Écrivez votre texte en arabe ou dans une autre langue...",generating:"Génération audio...",create:"Créer la voix off",login:"Se connecter",download:"Télécharger le fichier audio",foot:"Fonctionne avec ElevenLabs ou Gemini TTS lorsque les clés sont configurées. Les voix sont générées par IA ; le ton et les langues varient selon le modèle.",transcribeKicker:"TRANSCRIPTION",transcribeTitle:"Transcription audio et vidéo",transcribeIntro:"Téléversez un enregistrement audio ou vidéo pour extraire la parole.",transcribeEngine:"Moteur de transcription",file:"Fichier audio ou vidéo",transcribing:"Transcription en cours...",transcribe:"Transcrire en texte",transcript:"Transcription extraite",maxFile:"Taille maximale : 25 Mo. Deepgram ou AssemblyAI peuvent facturer selon la durée et l’offre."},
 es:{supabase:"Supabase no está configurado.",loginAudio:"Inicia sesión para crear audio.",loginTranscribe:"Inicia sesión para transcribir audio.",createError:"No se pudo crear el audio.",cloudMissing:"Se creó el audio, pero el almacenamiento en la nube no está configurado.",saved:"Audio creado y guardado en la nube. Es audio generado por IA.",transcribeError:"No se pudo transcribir el archivo.",transcribed:"La transcripción se completó correctamente.",assembly:"Tarea enviada a AssemblyAI. Esperando el resultado...",pollError:"No se pudo comprobar la tarea de transcripción.",failed:"La transcripción falló.",still:"La tarea sigue procesándose. Vuelve a consultar la actividad más tarde.",genericAudio:"Ocurrió un error al crear el audio.",genericTranscribe:"Ocurrió un error al transcribir el archivo.",kicker:"TEXTO A VOZ",title:"Estudio de audio y voz",intro:"Escribe el texto que quieres convertir en voz en off.",engine:"Motor de voz",auto:"Auto · NEXORA CORE",voice:"Voz",text:"Texto de voz",placeholder:"Escribe tu texto en árabe u otro idioma...",generating:"Generando audio...",create:"Crear voz en off",login:"Iniciar sesión",download:"Descargar archivo de audio",foot:"Funciona con ElevenLabs o Gemini TTS cuando se configuran las claves necesarias. Las voces son generadas por IA; el tono y los idiomas varían según el modelo.",transcribeKicker:"VOZ A TEXTO",transcribeTitle:"Transcripción de audio y vídeo",transcribeIntro:"Sube una grabación de audio o vídeo para extraer el habla.",transcribeEngine:"Motor de transcripción",file:"Archivo de audio o vídeo",transcribing:"Transcribiendo archivo...",transcribe:"Transcribir a texto",transcript:"Transcripción extraída",maxFile:"Tamaño máximo: 25 MB. Deepgram o AssemblyAI pueden cobrar según la duración y el plan."},
 de:{supabase:"Supabase ist nicht eingerichtet.",loginAudio:"Melde dich an, um Audio zu erstellen.",loginTranscribe:"Melde dich an, um Audio zu transkribieren.",createError:"Audio konnte nicht erstellt werden.",cloudMissing:"Audio erstellt, aber Cloud-Speicher ist nicht eingerichtet.",saved:"Audio erstellt und in der Cloud gespeichert. Dies ist KI-generiertes Audio.",transcribeError:"Datei konnte nicht transkribiert werden.",transcribed:"Transkription erfolgreich abgeschlossen.",assembly:"Auftrag an AssemblyAI gesendet. Ergebnis wird erwartet...",pollError:"Transkriptionsauftrag konnte nicht geprüft werden.",failed:"Transkription fehlgeschlagen.",still:"Der Auftrag wird noch verarbeitet. Prüfe die Aktivität später erneut.",genericAudio:"Beim Erstellen des Audios ist ein Fehler aufgetreten.",genericTranscribe:"Bei der Transkription ist ein Fehler aufgetreten.",kicker:"TEXT ZU SPRACHE",title:"Audio- und Sprachstudio",intro:"Schreibe den Text, der in ein Voiceover umgewandelt werden soll.",engine:"Sprach-Engine",auto:"Auto · NEXORA CORE",voice:"Stimme",text:"Voiceover-Text",placeholder:"Schreibe deinen Text auf Arabisch oder in einer anderen Sprache...",generating:"Audio wird erstellt...",create:"Voiceover erstellen",login:"Anmelden",download:"Audiodatei herunterladen",foot:"Funktioniert mit ElevenLabs oder Gemini TTS, sobald die erforderlichen Schlüssel eingerichtet sind. Stimmen werden per KI erzeugt; Ton und Sprachen hängen vom Modell ab.",transcribeKicker:"SPRACHE ZU TEXT",transcribeTitle:"Audio- und Videotranskription",transcribeIntro:"Lade eine Audio- oder Videoaufnahme hoch, um gesprochene Wörter zu extrahieren.",transcribeEngine:"Transkriptions-Engine",file:"Audio- oder Videodatei",transcribing:"Datei wird transkribiert...",transcribe:"In Text transkribieren",transcript:"Extrahiertes Transkript",maxFile:"Maximale Uploadgröße: 25 MB. Deepgram oder AssemblyAI können je nach Dateilänge und Tarif Gebühren erheben."}
} as const;
export default function AudioStudio() {
  const { locale } = useNexoraLocale();
  const t = words[locale];
  const [text, setText] = useState("");
  const [provider, setProvider] = useState<"elevenlabs" | "google" | "auto">("auto");
  const [voice, setVoice] = useState("Kore");
  const [audio, setAudio] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [transcriptionProvider, setTranscriptionProvider] = useState<"deepgram" | "assemblyai">("deepgram");
  const [transcriptionFile, setTranscriptionFile] = useState<File | null>(null);
  const [transcription, setTranscription] = useState("");
  const [transcriptionBusy, setTranscriptionBusy] = useState(false);
  const [transcriptionNotice, setTranscriptionNotice] = useState("");

  async function generate() {
    if (!text.trim() || busy) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) { setNotice(t.supabase); return; }
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) { setNotice(t.loginAudio); return; }
    setBusy(true); setAudio(""); setNotice("");
    try {
      const response = await fetch("/api/ai/engine", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
        body: JSON.stringify({ task: "audio", text, provider, voice })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || t.createError);
      const preview = "data:" + data.mimeType + ";base64," + data.audio;
      setAudio(preview);
      const bytes = Uint8Array.from(atob(data.audio), (character) => character.charCodeAt(0));
      const blob = new Blob([bytes], { type: data.mimeType });
      const extension = data.mimeType === "audio/wav" ? "wav" : "mp3";
      const path = session.user.id + "/uploads/" + crypto.randomUUID() + "-voiceover." + extension;
      const { error: storageError } = await supabase.storage.from("nexora-files").upload(path, blob, { contentType: data.mimeType, upsert: false });
      if (storageError) {
        setNotice(t.cloudMissing);
      } else {
        const { data: signed, error: signedError } = await supabase.storage.from("nexora-files").createSignedUrl(path, 3600);
        if (signedError || !signed?.signedUrl) {
          setNotice(t.cloudMissing);
        } else {
          setAudio(signed.signedUrl);
          setNotice(t.saved);
        }
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : t.genericAudio);
    } finally { setBusy(false); }
  }

  async function transcribe() {
    if (!transcriptionFile || transcriptionBusy) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) { setTranscriptionNotice("إعداد Supabase غير موجود بعد."); return; }
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) { setTranscriptionNotice("سجّل الدخول أولاً لتفريغ الصوت."); return; }
    setTranscriptionBusy(true); setTranscription(""); setTranscriptionNotice("");
    try {
      const form = new FormData();
      form.set("file", transcriptionFile);
      form.set("task", "transcribe");
      form.set("provider", transcriptionProvider);
      const response = await fetch("/api/ai/transcribe", {
        method: "POST",
        headers: { Authorization: "Bearer " + session.access_token },
        body: form
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || t.transcribeError);
      if (data.status === "COMPLETED" && data.transcript) {
        setTranscription(data.transcript);
        setTranscriptionNotice(t.transcribed);
      } else if (data.jobId) {
        setTranscriptionNotice(t.assembly);
        let finished = false;
        for (let attempt = 0; attempt < 120; attempt++) {
          await new Promise((resolve) => setTimeout(resolve, 5000));
          const poll = await fetch("/api/ai/transcribe?jobId=" + encodeURIComponent(data.jobId), {
            headers: { Authorization: "Bearer " + session.access_token }
          });
          const result = await poll.json();
          if (!poll.ok) throw new Error(result.error || t.pollError);
          if (result.status === "COMPLETED" && result.transcript) {
            setTranscription(result.transcript);
            setTranscriptionNotice("اكتمل تفريغ الملف عبر AssemblyAI.");
            finished = true;
            break;
          }
          if (result.status === "FAILED") throw new Error(result.error || t.failed);
        }
        if (!finished) throw new Error(t.still);
      }
    } catch (error) {
      setTranscriptionNotice(error instanceof Error ? error.message : t.genericTranscribe);
    } finally { setTranscriptionBusy(false); }
  }

  return <><section className="audio-studio-panel">
    <div className="image-studio-head"><div><span className="section-kicker">{t.kicker}</span><h3>{t.title}</h3><p>{t.intro}</p></div><span><AudioLines size={22} /></span></div>
    <div className="audio-options"><label>{t.engine}<select value={provider} onChange={(e) => setProvider(e.target.value as "elevenlabs" | "google" | "auto")} disabled={busy}><option value="auto">{t.auto}</option><option value="elevenlabs">ElevenLabs</option><option value="google">Google Gemini TTS</option></select></label>{provider === "google" && <label>{t.voice}<select value={voice} onChange={(e) => setVoice(e.target.value)} disabled={busy}><option>Kore</option><option>Puck</option><option>Charon</option><option>Fenrir</option><option>Aoede</option><option>Callirrhoe</option><option>Enceladus</option><option>Orus</option><option>Zephyr</option><option>Schedar</option></select></label>}</div>
    <label className="image-prompt-label">{t.text}<textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} placeholder={t.placeholder} /></label>
    <button className="image-generate-btn" onClick={() => void generate()} disabled={busy || !text.trim()}>{busy ? <LoaderCircle size={17} className="spin" /> : <Mic2 size={17} />}{busy ? t.generating : t.create}</button>
    {notice && <p className="image-studio-notice" role="status">{notice} {(notice === t.loginAudio || notice === t.loginTranscribe) && <Link href="/login">{t.login}</Link>}</p>}
    {audio && <div className="audio-result"><audio controls src={audio} /><a href={audio} download={provider === "google" ? "nexora-voiceover.wav" : "nexora-voiceover.mp3"}><Download size={16} /> {t.download}</a></div>}
    <p className="image-studio-foot">{t.foot}</p>
  </section><section className="audio-studio-panel">
    <div className="image-studio-head"><div><span className="section-kicker">{t.transcribeKicker}</span><h3>{t.transcribeTitle}</h3><p>{t.transcribeIntro}</p></div><span><AudioLines size={22} /></span></div>
    <div className="audio-options"><label>{t.transcribeEngine}<select value={transcriptionProvider} onChange={(e) => setTranscriptionProvider(e.target.value as "deepgram" | "assemblyai")} disabled={transcriptionBusy}><option value="deepgram">Deepgram Nova 3</option><option value="assemblyai">AssemblyAI Universal</option></select></label></div>
    <label className="image-prompt-label">{t.file}<input type="file" accept="audio/*,video/*" onChange={(e) => setTranscriptionFile(e.target.files?.[0] || null)} disabled={transcriptionBusy} /></label>
    <button className="image-generate-btn" onClick={() => void transcribe()} disabled={transcriptionBusy || !transcriptionFile}>{transcriptionBusy ? <LoaderCircle size={17} className="spin" /> : <Mic2 size={17} />}{transcriptionBusy ? t.transcribing : t.transcribe}</button>
    {transcriptionNotice && <p className="image-studio-notice" role="status">{transcriptionNotice}</p>}
    {transcription && <label className="image-prompt-label">{t.transcript}<textarea value={transcription} readOnly rows={8} /></label>}
    <p className="image-studio-foot">{t.maxFile}</p>
  </section><MusicStudio /></>;
}
