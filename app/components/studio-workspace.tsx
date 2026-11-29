"use client";

import { useEffect, useState } from "react";
import { Bookmark, CheckCircle2, FilePlus2, Sparkles } from "lucide-react";
import AIChat from "./ai-chat";
import ImageStudio from "./image-studio";
import VideoStudio from "./video-studio";
import AudioStudio from "./audio-studio";
import CreativeStudio from "./creative-studio";
import { getSupabaseBrowserClient } from "../../lib/supabase/client";
import { useNexoraLocale } from "../../lib/use-nexora-locale";

type Props = { id: string; title: string; desc: string; initialPrompt?: string };
type Draft = { id: string; studio: string; title: string; prompt: string; format: string; resolution: string; createdAt: string };

const formats: Record<string, string[]> = {
  coding: ["كتابة كود", "تصحيح الأخطاء", "اختبارات برمجية", "مراجعة وتحسين"],
  software: ["برنامج سطح مكتب", "نظام إدارة", "واجهة API", "تطبيق متكامل"],
  web: ["موقع إلكتروني", "تطبيق ويب", "صفحة هبوط", "لوحة تحكم"],
  games: ["لعبة ثنائية الأبعاد", "لعبة ثلاثية الأبعاد", "شخصية لعبة", "بيئة ومراحل"],
  images: ["صورة واقعية", "رسم فني", "تصميم منتج", "ملصق إعلاني"],
  videos: ["فيديو قصير", "إعلان", "مشهد سينمائي", "فيديو من صور"],
  cinema: ["فكرة فيلم", "مشهد سينمائي", "لوحة مشاهد", "سيناريو"],
  series: ["مسلسل", "حلقة", "شخصيات", "سيناريو حلقة"],
  audio: ["تعليق صوتي", "مؤثرات صوتية", "موسيقى", "تنقية صوت"],
  assistant: ["كتابة وتخطيط", "بحث وتحليل", "برمجة", "عصف ذهني"]
};

const words = {
 en:{work:"WORKSPACE",projectType:"Project type",resolution:"Target resolution",supported:"when supported by engine",prompt:"Describe your idea in detail",placeholder:"Describe the project, style, details, and the result you expect...",saving:"Saving...",save:"Save as draft",hint:"Drafts can be saved locally and to the cloud when signed in. Actual generation requires a connected engine.",drafts:"Your saved drafts",open:"Open draft",empty:"No drafts saved yet. Write your idea and save it to find it here.",saved:"Draft saved on this device and in your cloud projects.",localSaved:"Draft saved on this device, but cloud saving failed: ",signIn:"Draft saved on this device. Sign in to save a cloud copy.",localOnly:"Draft saved on this device only. Enable Supabase for cloud storage.",offline:"Draft saved on this device, but cloud storage is currently unreachable.",savedShort:"Draft saved.",notApplicable:"Not applicable",formats:{coding:["Write code","Fix bugs","Software tests","Review and improve"],software:["Desktop software","Management system","API interface","Complete application"],web:["Website","Web application","Landing page","Dashboard"],games:["2D game","3D game","Game character","Environment and levels"],images:["Realistic image","Art illustration","Product design","Advertising poster"],videos:["Short video","Advertisement","Cinematic scene","Video from images"],cinema:["Film concept","Cinematic scene","Storyboard","Screenplay"],series:["Series","Episode","Characters","Episode screenplay"],audio:["Voiceover","Sound effects","Music","Audio cleanup"],assistant:["Writing and planning","Research and analysis","Programming","Brainstorming"]}},
 ar:{work:"مساحة العمل",projectType:"نوع المشروع",resolution:"الدقة المستهدفة",supported:"عند دعم المحرك",prompt:"{t.prompt}",placeholder:"اكتب وصف المشروع، الأسلوب، التفاصيل والنتيجة التي تتوقعها...",saving:"جارٍ الحفظ...",save:"حفظ كمسودة",hint:"{t.hint}",drafts:"{t.drafts}",open:"فتح المسودة",empty:"{t.empty}",saved:"تم حفظ المسودة على هذا الجهاز وفي مشاريع حسابك السحابية.",localSaved:"حُفظت المسودة على هذا الجهاز، لكن تعذر حفظها سحابياً: ",signIn:"حُفظت المسودة على هذا الجهاز. سجّل الدخول لحفظ نسخة سحابية.",localOnly:"حُفظت المسودة على هذا الجهاز فقط. فعّل Supabase للحفظ السحابي.",offline:"حُفظت المسودة على هذا الجهاز، لكن تعذر الاتصال بالتخزين السحابي حالياً.",savedShort:"تم حفظ المسودة.",notApplicable:"غير مطبق",formats:{coding:["كتابة كود","تصحيح الأخطاء","اختبارات برمجية","مراجعة وتحسين"],software:["برنامج سطح مكتب","نظام إدارة","واجهة API","تطبيق متكامل"],web:["موقع إلكتروني","تطبيق ويب","صفحة هبوط","لوحة تحكم"],games:["لعبة ثنائية الأبعاد","لعبة ثلاثية الأبعاد","شخصية لعبة","بيئة ومراحل"],images:["صورة واقعية","رسم فني","تصميم منتج","ملصق إعلاني"],videos:["فيديو قصير","إعلان","مشهد سينمائي","فيديو من صور"],cinema:["فكرة فيلم","مشهد سينمائي","لوحة مشاهد","سيناريو"],series:["مسلسل","حلقة","شخصيات","سيناريو حلقة"],audio:["تعليق صوتي","مؤثرات صوتية","موسيقى","تنقية صوت"],assistant:["كتابة وتخطيط","بحث وتحليل","برمجة","عصف ذهني"]}},
 fr:{work:"ESPACE DE TRAVAIL",projectType:"Type de projet",resolution:"Résolution cible",supported:"si le moteur le prend en charge",prompt:"Décrivez votre idée en détail",placeholder:"Décrivez le projet, le style, les détails et le résultat attendu...",saving:"Enregistrement...",save:"Enregistrer comme brouillon",hint:"Les brouillons peuvent être enregistrés localement et dans le cloud après connexion. La génération nécessite un moteur connecté.",drafts:"Vos brouillons enregistrés",open:"Ouvrir le brouillon",empty:"Aucun brouillon. Décrivez votre idée et enregistrez-la ici.",saved:"Brouillon enregistré sur cet appareil et dans vos projets cloud.",localSaved:"Brouillon enregistré localement, mais l’enregistrement cloud a échoué : ",signIn:"Brouillon enregistré localement. Connectez-vous pour en conserver une copie cloud.",localOnly:"Brouillon enregistré uniquement sur cet appareil. Activez Supabase pour le stockage cloud.",offline:"Brouillon enregistré localement, mais le stockage cloud est inaccessible.",savedShort:"Brouillon enregistré.",notApplicable:"Non applicable",formats:{coding:["Écrire du code","Corriger des bugs","Tests logiciels","Réviser et améliorer"],software:["Logiciel de bureau","Système de gestion","Interface API","Application complète"],web:["Site web","Application web","Page d’accueil","Tableau de bord"],games:["Jeu 2D","Jeu 3D","Personnage de jeu","Environnement et niveaux"],images:["Image réaliste","Illustration artistique","Design produit","Affiche publicitaire"],videos:["Vidéo courte","Publicité","Scène cinématographique","Vidéo à partir d’images"],cinema:["Concept de film","Scène cinéma","Storyboard","Scénario"],series:["Série","Épisode","Personnages","Scénario d’épisode"],audio:["Voix off","Effets sonores","Musique","Nettoyage audio"],assistant:["Rédaction et planification","Recherche et analyse","Programmation","Brainstorming"]}},
 es:{work:"ESPACIO DE TRABAJO",projectType:"Tipo de proyecto",resolution:"Resolución objetivo",supported:"cuando el motor lo admita",prompt:"Describe tu idea en detalle",placeholder:"Describe el proyecto, el estilo, los detalles y el resultado esperado...",saving:"Guardando...",save:"Guardar como borrador",hint:"Los borradores se pueden guardar localmente y en la nube al iniciar sesión. La generación requiere un motor conectado.",drafts:"Tus borradores guardados",open:"Abrir borrador",empty:"Aún no hay borradores. Escribe tu idea y guárdala para encontrarla aquí.",saved:"Borrador guardado en este dispositivo y en tus proyectos en la nube.",localSaved:"Borrador guardado en este dispositivo, pero falló el guardado en la nube: ",signIn:"Borrador guardado en este dispositivo. Inicia sesión para guardar una copia en la nube.",localOnly:"Borrador guardado solo en este dispositivo. Activa Supabase para el almacenamiento en la nube.",offline:"Borrador guardado localmente, pero el almacenamiento en la nube no está disponible.",savedShort:"Borrador guardado.",notApplicable:"No aplicable",formats:{coding:["Escribir código","Corregir errores","Pruebas de software","Revisar y mejorar"],software:["Software de escritorio","Sistema de gestión","Interfaz API","Aplicación completa"],web:["Sitio web","Aplicación web","Página de destino","Panel de control"],games:["Juego 2D","Juego 3D","Personaje de juego","Entorno y niveles"],images:["Imagen realista","Ilustración artística","Diseño de producto","Cartel publicitario"],videos:["Vídeo corto","Anuncio","Escena cinematográfica","Vídeo desde imágenes"],cinema:["Concepto de película","Escena cinematográfica","Storyboard","Guion"],series:["Serie","Episodio","Personajes","Guion de episodio"],audio:["Locución","Efectos de sonido","Música","Limpieza de audio"],assistant:["Redacción y planificación","Investigación y análisis","Programación","Lluvia de ideas"]}},
 de:{work:"ARBEITSBEREICH",projectType:"Projekttyp",resolution:"Zielauflösung",supported:"wenn von der Engine unterstützt",prompt:"Beschreibe deine Idee im Detail",placeholder:"Beschreibe Projekt, Stil, Details und das gewünschte Ergebnis...",saving:"Wird gespeichert...",save:"Als Entwurf speichern",hint:"Entwürfe können lokal und nach Anmeldung in der Cloud gespeichert werden. Für die Generierung ist eine verbundene Engine erforderlich.",drafts:"Deine gespeicherten Entwürfe",open:"Entwurf öffnen",empty:"Noch keine Entwürfe. Beschreibe deine Idee und speichere sie hier.",saved:"Entwurf auf diesem Gerät und in deinen Cloud-Projekten gespeichert.",localSaved:"Entwurf lokal gespeichert, aber Cloud-Speicherung fehlgeschlagen: ",signIn:"Entwurf lokal gespeichert. Melde dich an, um eine Cloud-Kopie zu speichern.",localOnly:"Entwurf nur auf diesem Gerät gespeichert. Aktiviere Supabase für Cloud-Speicher.",offline:"Entwurf lokal gespeichert, aber Cloud-Speicher ist derzeit nicht erreichbar.",savedShort:"Entwurf gespeichert.",notApplicable:"Nicht zutreffend",formats:{coding:["Code schreiben","Fehler beheben","Softwaretests","Überprüfen und verbessern"],software:["Desktopsoftware","Verwaltungssystem","API-Schnittstelle","Vollständige Anwendung"],web:["Website","Webanwendung","Landingpage","Dashboard"],games:["2D-Spiel","3D-Spiel","Spielfigur","Umgebung und Level"],images:["Realistisches Bild","Künstlerische Illustration","Produktdesign","Werbeplakat"],videos:["Kurzvideo","Werbung","Filmszene","Video aus Bildern"],cinema:["Filmkontzept","Filmszene","Storyboard","Drehbuch"],series:["Serie","Episode","Figuren","Episodendrehbuch"],audio:["Voiceover","Soundeffekte","Musik","Audiobearbeitung"],assistant:["Schreiben und Planen","Recherche und Analyse","Programmierung","Brainstorming"]}}
} as const;
export default function StudioWorkspace({ id, title, desc, initialPrompt = "" }: Props) {\n  const { locale } = useNexoraLocale();\n  const t = words[locale];\n  const localizedFormats = t.formats[id as keyof typeof t.formats] || t.formats.assistant;
  const [format, setFormat] = useState(localizedFormats[0]);
  const [resolution, setResolution] = useState("2K");
  const [prompt, setPrompt] = useState("");
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [saved, setSaved] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("nexora-local-drafts");
      if (stored) {
        const parsed: unknown = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          const valid = parsed.filter((item): item is Draft =>
            Boolean(item) &&
            typeof item === "object" &&
            typeof item.id === "string" &&
            typeof item.studio === "string" &&
            typeof item.title === "string" &&
            typeof item.prompt === "string" &&
            typeof item.format === "string" &&
            typeof item.resolution === "string" &&
            typeof item.createdAt === "string"
          ).slice(0, 30);
          setDrafts(valid);
        }
      }
    } catch { /* Ignore unavailable local storage */ }
  }, []);

  useEffect(() => { setFormat(localizedFormats[0]); setSaved(false); }, [id, locale]);

  async function saveDraft() {
    if (!prompt.trim() || saving) return;
    setSaving(true);
    setSaveMessage("");
    const draft: Draft = {
      id: `${Date.now()}`, studio: title, title: format, prompt: prompt.trim(), format,
      resolution: id === "images" || id === "videos" ? resolution : t.notApplicable,
      createdAt: new Date().toLocaleString(locale)
    };
    const next = [draft, ...drafts].slice(0, 30);
    setDrafts(next);
    try { localStorage.setItem("nexora-local-drafts", JSON.stringify(next)); } catch { /* Local storage may be unavailable */ }

    try {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (user && !authError) {
          const projectType = id === "web" ? "web" : id === "coding" || id === "software" ? "software" : id === "games" ? "game" : id === "images" ? "image" : ["videos", "cinema", "series"].includes(id) ? "video" : id === "audio" ? "audio" : "general";
          const { error } = await supabase.from("projects").insert({
            owner_id: user.id,
            name: (format + " · " + title).slice(0, 120),
            description: prompt.trim().slice(0, 500),
            project_type: projectType,
            content: { source: "studio_draft", studio: id, title: format, prompt: prompt.trim(), resolution: draft.resolution, createdAt: draft.createdAt }
          });
          if (!error) setSaveMessage(t.saved);
          else setSaveMessage(t.localSaved + error.message);
        } else {
          setSaveMessage(t.signIn);
        }
      } else {
        setSaveMessage(t.localOnly);
      }
    } catch {
      setSaveMessage(t.offline);
    } finally {
      setSaved(true);
      setSaving(false);
    }
  }

  return (
    <section className="workspace-detail" aria-label={title}>
      <div className="workspace-detail-head">
        <div><span className="section-kicker">{t.work} · {title}</span><h2>{title}</h2><p>{desc}</p></div>
        <span className="workspace-detail-icon"><Sparkles size={20} /></span>
      </div>
      {id === "assistant" ? <AIChat initialPrompt={initialPrompt} /> : id === "images" ? <ImageStudio /> : id === "videos" ? <VideoStudio /> : id === "audio" ? <AudioStudio /> : ["coding", "software", "web", "games", "cinema", "series"].includes(id) ? <CreativeStudio studio={id as "coding" | "software" | "web" | "games" | "cinema" | "series"} /> : <>
      <div className="workspace-fields">
        <label>{t.projectType}
          <select value={format} onChange={(e) => { setFormat(e.target.value); setSaved(false); }}>
            {localizedFormats.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        {(id === "images" || id === "videos") && <label>{t.resolution}
          <select value={resolution} onChange={(e) => setResolution(e.target.value)}>
            <option value="2K">2K — {t.supported}</option>
            <option value="4K">4K — {t.supported}</option>
            <option value="1080p">1080p</option>
          </select>
        </label>}
      </div>
      <label className="workspace-prompt-label">صف فكرتك بالتفصيل
        <textarea value={prompt} onChange={(e) => { setPrompt(e.target.value); setSaved(false); }} rows={5} placeholder={t.placeholder} />
      </label>
      <div className="workspace-actions">
        <button className="workspace-save" onClick={() => void saveDraft()} disabled={!prompt.trim() || saving}><Bookmark size={16} /> {saving ? t.saving : t.save}</button>
        <span className="workspace-hint">يمكن حفظ المسودات محلياً وسحابياً عند تسجيل الدخول. التوليد الفعلي يحتاج ربط محرك مناسب.</span>
      </div>
      {saved && <div className="workspace-success"><CheckCircle2 size={16} /> {saveMessage || t.savedShort}</div>}
      <div className="drafts-heading"><div><FilePlus2 size={17} /><b>مسوداتك المحفوظة</b></div><span>{drafts.length} / 30</span></div>
      {drafts.length > 0 ? <div className="draft-list">{drafts.slice(0, 4).map((draft) => <article className="draft-item" key={draft.id}><div><b>{draft.title}</b><small>{draft.studio} · {draft.createdAt}</small><p>{draft.prompt}</p></div><button onClick={() => { setPrompt(draft.prompt); setFormat(draft.format); setSaved(false); }}>{t.open}</button></article>)}</div> : <p className="draft-empty">ما في مسودات محفوظة بعد. اكتب فكرتك واحفظها لتلاقيها هون.</p>}
      </>}
    </section>
  );
}
