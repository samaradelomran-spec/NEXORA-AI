"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Download, Image as ImageIcon, LoaderCircle, Sparkles } from "lucide-react";
import { getSupabaseBrowserClient } from "../../lib/supabase/client";
import { useNexoraLocale } from "../../lib/use-nexora-locale";

const words = {
 en:{supabase:"Supabase is not configured.",loginRequired:"Sign in first to generate images.",createError:"Could not generate the image.",saved:"Image generated and saved to cloud storage.",cloudMissing:"Image generated at target resolution, but cloud storage is not configured.",saveError:"An error occurred while generating the image.",kicker:"LIVE IMAGE GENERATION",title:"Image studio",intro:"Describe the image and select a target resolution.",provider:"Image engine",auto:"Auto · NEXORA CORE",stabilityNote:"Stability AI uses the model's default resolution; 2K or 4K output is not guaranteed. Choose Gemini or OpenAI for higher resolution.",falNote:"FLUX 2 Pro supports sizes up to approximately 2K on this route; 4K is unavailable. Choose Gemini or OpenAI for 4K.",prompt:"Image description",placeholder:"Example: a cinematic futuristic city at sunset, realistic lighting and fine detail...",resolution:"Target resolution",target2k:"2K — target",target4k:"4K — target depending on model",standard:"Standard mode — provider dependent",choose:"Choose Gemini or OpenAI. 2K and 4K depend on model support.",realism:"Improve realism and detail",pro:"Pro feature",generating:"Generating image...",create:"Generate image",login:"Sign in",alt:"Generated image",download:"Download image",foot:"Resolution depends on the selected image model and provider account. Available resolution and cost vary by engine. Some Gemini models support 2K and 4K; 4K on OpenAI may be experimental depending on the model."},
 ar:{supabase:"إعداد Supabase غير موجود بعد.",loginRequired:"سجّل الدخول أولاً لإنشاء الصور.",createError:"تعذر إنشاء الصورة.",saved:"تم إنشاء الصورة عبر المحرك المختار وحفظ نسخة منها سحابياً.",cloudMissing:"تم إنشاء الصورة بالدقة المستهدفة، لكن التخزين السحابي لم يُفعّل بعد.",saveError:"حدث خطأ أثناء إنشاء الصورة.",kicker:"توليد صور مباشر",title:"استوديو الصور",intro:"اكتب وصف الصورة وحدد الدقة المستهدفة.",provider:"محرك الصور",auto:"تلقائي · NEXORA CORE",stabilityNote:"Stability AI يستخدم الدقة الافتراضية للنموذج؛ لا يضمن إخراج 2K أو 4K. اختر Gemini أو OpenAI عند الحاجة إلى دقة أعلى.",falNote:"FLUX 2 Pro يدعم أحجاماً حتى 2K تقريباً عبر هذا المسار؛ 4K غير متاح هنا. اختر Gemini أو OpenAI لـ 4K.",prompt:"وصف الصورة",placeholder:"مثال: مشهد سينمائي لمدينة مستقبلية عند الغروب، إضاءة واقعية وتفاصيل دقيقة...",resolution:"الدقة المستهدفة",target2k:"2K — مستهدف",target4k:"4K — مستهدف حسب النموذج",standard:"الوضع القياسي — حسب المحرك",choose:"اختر Gemini أو OpenAI. 2K و4K حسب دعم النموذج المختار.",realism:"تحسين الواقعية والتفاصيل",pro:"ميزة Pro",generating:"جارٍ إنشاء الصورة...",create:"إنشاء الصورة",login:"تسجيل الدخول",alt:"الصورة التي تم إنشاؤها",download:"تنزيل الصورة",foot:"الدقة تعتمد على دعم نموذج الصور وحساب المزود. قد تختلف الدقة المتاحة والتكلفة حسب المحرك. بعض نماذج Gemini تدعم 2K و4K؛ وقد تكون 4K لدى OpenAI تجريبية بحسب النموذج."},
 fr:{supabase:"Supabase n’est pas configuré.",loginRequired:"Connectez-vous pour générer des images.",createError:"Impossible de générer l’image.",saved:"Image générée et enregistrée dans le stockage cloud.",cloudMissing:"Image générée à la résolution cible, mais le stockage cloud n’est pas configuré.",saveError:"Une erreur s’est produite pendant la génération.",kicker:"GÉNÉRATION D’IMAGES EN DIRECT",title:"Studio d’images",intro:"Décrivez l’image et choisissez une résolution cible.",provider:"Moteur d’image",auto:"Auto · NEXORA CORE",stabilityNote:"Stability AI utilise la résolution par défaut du modèle ; le 2K ou 4K n’est pas garanti. Choisissez Gemini ou OpenAI pour une résolution supérieure.",falNote:"FLUX 2 Pro prend en charge jusqu’à environ 2K sur ce parcours ; le 4K n’est pas disponible. Choisissez Gemini ou OpenAI pour le 4K.",prompt:"Description de l’image",placeholder:"Exemple : ville futuriste au coucher du soleil, éclairage réaliste et détails fins...",resolution:"Résolution cible",target2k:"2K — cible",target4k:"4K — selon le modèle",standard:"Mode standard — selon le fournisseur",choose:"Choisissez Gemini ou OpenAI. Le 2K et le 4K dépendent du modèle.",realism:"Améliorer le réalisme et les détails",pro:"Fonctionnalité Pro",generating:"Génération de l’image...",create:"Générer l’image",login:"Se connecter",alt:"Image générée",download:"Télécharger l’image",foot:"La résolution dépend du modèle et du compte fournisseur. Les résolutions et les coûts varient selon le moteur. Certains modèles Gemini prennent en charge le 2K et le 4K ; le 4K d’OpenAI peut être expérimental selon le modèle."},
 es:{supabase:"Supabase no está configurado.",loginRequired:"Inicia sesión para generar imágenes.",createError:"No se pudo generar la imagen.",saved:"Imagen generada y guardada en el almacenamiento en la nube.",cloudMissing:"Imagen generada con la resolución objetivo, pero el almacenamiento en la nube no está configurado.",saveError:"Ocurrió un error al generar la imagen.",kicker:"GENERACIÓN DE IMÁGENES EN DIRECTO",title:"Estudio de imágenes",intro:"Describe la imagen y selecciona una resolución objetivo.",provider:"Motor de imagen",auto:"Auto · NEXORA CORE",stabilityNote:"Stability AI usa la resolución predeterminada del modelo; no garantiza 2K o 4K. Elige Gemini u OpenAI para mayor resolución.",falNote:"FLUX 2 Pro admite tamaños de hasta aproximadamente 2K en esta ruta; 4K no está disponible. Elige Gemini u OpenAI para 4K.",prompt:"Descripción de la imagen",placeholder:"Ejemplo: ciudad futurista cinematográfica al atardecer, iluminación realista y detalles precisos...",resolution:"Resolución objetivo",target2k:"2K — objetivo",target4k:"4K — según el modelo",standard:"Modo estándar — depende del proveedor",choose:"Elige Gemini u OpenAI. 2K y 4K dependen del modelo.",realism:"Mejorar realismo y detalles",pro:"Función Pro",generating:"Generando imagen...",create:"Generar imagen",login:"Iniciar sesión",alt:"Imagen generada",download:"Descargar imagen",foot:"La resolución depende del modelo y de la cuenta del proveedor. La resolución y el coste varían según el motor. Algunos modelos Gemini admiten 2K y 4K; 4K en OpenAI puede ser experimental según el modelo."},
 de:{supabase:"Supabase ist nicht eingerichtet.",loginRequired:"Melde dich an, um Bilder zu erstellen.",createError:"Bild konnte nicht erstellt werden.",saved:"Bild erstellt und im Cloud-Speicher gesichert.",cloudMissing:"Bild mit Zielauflösung erstellt, aber Cloud-Speicher ist nicht eingerichtet.",saveError:"Beim Erstellen des Bildes ist ein Fehler aufgetreten.",kicker:"LIVE-BILDERZEUGUNG",title:"Bildstudio",intro:"Beschreibe das Bild und wähle eine Zielauflösung.",provider:"Bild-Engine",auto:"Auto · NEXORA CORE",stabilityNote:"Stability AI verwendet die Standardauflösung des Modells; 2K oder 4K sind nicht garantiert. Wähle Gemini oder OpenAI für höhere Auflösungen.",falNote:"FLUX 2 Pro unterstützt auf diesem Weg Größen bis etwa 2K; 4K ist nicht verfügbar. Wähle Gemini oder OpenAI für 4K.",prompt:"Bildbeschreibung",placeholder:"Beispiel: filmische futuristische Stadt bei Sonnenuntergang, realistisches Licht und feine Details...",resolution:"Zielauflösung",target2k:"2K — Ziel",target4k:"4K — abhängig vom Modell",standard:"Standardmodus — abhängig vom Anbieter",choose:"Wähle Gemini oder OpenAI. 2K und 4K hängen von der Modellunterstützung ab.",realism:"Realismus und Details verbessern",pro:"Pro-Funktion",generating:"Bild wird erstellt...",create:"Bild erstellen",login:"Anmelden",alt:"Generiertes Bild",download:"Bild herunterladen",foot:"Die Auflösung hängt vom Bildmodell und Anbieter-Konto ab. Verfügbarkeit und Kosten variieren je nach Engine. Einige Gemini-Modelle unterstützen 2K und 4K; 4K bei OpenAI kann je nach Modell experimentell sein."}
} as const;
export default function ImageStudio() {
  const { locale } = useNexoraLocale();
  const t = words[locale];
  const [prompt, setPrompt] = useState("");
  const [isPro, setIsPro] = useState(false);
  const [realismBoost, setRealismBoost] = useState(false);
  const [resolution, setResolution] = useState("1080p");
  const [provider, setProvider] = useState<"openai" | "google" | "stability" | "fal" | "auto">("auto");
  const [image, setImage] = useState("");
  const [imageFilename, setImageFilename] = useState("nexora-generated-image.png");
  const [busy, setBusy] = useState(false);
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

  async function generate() {
    if (!prompt.trim() || busy) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) { setNotice(t.supabase); return; }
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) { setNotice(t.loginRequired); return; }
    setBusy(true); setNotice(""); setImage("");
    try {
      const response = await fetch("/api/ai/engine", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ task: "image", prompt, resolution, provider, realismBoost })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || t.createError);
      const preview = `data:${data.mimeType};base64,${data.image}`;
      setImage(preview);
      const bytes = Uint8Array.from(atob(data.image), (character) => character.charCodeAt(0));
      const blob = new Blob([bytes], { type: data.mimeType });
      const extension = data.mimeType === "image/jpeg" ? "jpg" : data.mimeType === "image/webp" ? "webp" : "png";
      setImageFilename("nexora-generated-image." + extension);
      const path = session.user.id + "/uploads/" + crypto.randomUUID() + "-generated-image." + extension;
      const { error: storageError } = await supabase.storage.from("nexora-files").upload(path, blob, { contentType: data.mimeType, upsert: false });
      if (storageError) {
        setNotice(`${t.cloudMissing} ${data.model}`);
      } else {
        const { data: signed, error: signedError } = await supabase.storage.from("nexora-files").createSignedUrl(path, 3600);
        if (signedError || !signed?.signedUrl) {
          setNotice(`${t.cloudMissing} ${data.model}`);
        } else {
          setImage(signed.signedUrl);
          setNotice(`${t.saved} ${data.resolution}.`);
        }
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : t.saveError);
    } finally { setBusy(false); }
  }

  return <section className="image-studio-panel">
    <div className="image-studio-head"><div><span className="section-kicker">{t.kicker}</span><h3>{t.title}</h3><p>{t.intro}</p></div><span><ImageIcon size={22} /></span></div>
    <div className="image-engine-select"><label>{t.provider}<select value={provider} onChange={(e) => { const next = e.target.value as "openai" | "google" | "stability" | "fal" | "auto"; setProvider(next); if ((next === "stability" || next === "fal") && resolution === "4K") setResolution("2K"); }} disabled={busy}><option value="auto">{t.auto}</option><option value="google">Google Gemini Image</option><option value="openai">OpenAI Images</option><option value="stability">Stability AI</option><option value="fal">FLUX 2 Pro · fal.ai</option></select></label></div>
    {provider === "stability" && <p className="image-engine-note">{t.stabilityNote}</p>}{provider === "fal" && <p className="image-engine-note">{t.falNote}</p>}
    <label className="image-prompt-label">{t.prompt}<textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={5} placeholder={t.placeholder} /></label>
    <div className="image-studio-controls"><label>{t.resolution}<select value={resolution} onChange={(e) => setResolution(e.target.value)}><option value="2K">{t.target2k}</option>{(provider === "google" || provider === "openai") && <option value="4K">{t.target4k}</option>}<option value="1080p">{t.standard}</option></select></label><span>{t.choose}</span></div>
    <label className="image-engine-note"><input type="checkbox" checked={realismBoost} onChange={(e) => setRealismBoost(e.target.checked)} disabled={!isPro || busy} /> {t.realism} {isPro ? "(Pro)" : "— " + t.pro}</label>
    <button className="image-generate-btn" onClick={() => void generate()} disabled={busy || !prompt.trim()}>{busy ? <LoaderCircle size={17} className="spin" /> : <Sparkles size={17} />}{busy ? t.generating : t.create}</button>
    {notice && <p className="image-studio-notice" role="status">{notice} {notice === t.loginRequired && <Link href="/login">{t.login}</Link>}</p>}
    {image && <div className="image-result"><img src={image} alt={t.alt} /><a href={image} download={imageFilename}><Download size={16} /> {t.download}</a></div>}
    <p className="image-studio-foot">{t.foot}</p>
  </section>;
}
