"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Code2, Gamepad2, Clapperboard, Film, LoaderCircle, Save, Sparkles } from "lucide-react";
import { getSupabaseBrowserClient } from "../../lib/supabase/client";
import { useNexoraLocale } from "../../lib/use-nexora-locale";

type Studio = "coding" | "software" | "web" | "games" | "cinema" | "series";
const studioSettings: Record<Studio, { firstLabel: string; firstOptions: string[]; secondLabel: string; secondOptions: string[] }> = {
  coding: { firstLabel: "لغة البرمجة", firstOptions: ["TypeScript", "JavaScript", "Python", "Java", "C#", "Go", "Rust"], secondLabel: "نوع المهمة", secondOptions: ["بناء ميزة جديدة", "تصحيح الأخطاء", "مراجعة وتحسين", "اختبارات وأمان"] },
  software: { firstLabel: "نوع المنتج", firstOptions: ["تطبيق ويب", "تطبيق سطح مكتب", "تطبيق جوال", "نظام داخلي للشركات", "API وخدمات خلفية"], secondLabel: "مستوى الحل", secondOptions: ["نموذج أولي", "نسخة MVP", "منتج جاهز للإنتاج"] },
  web: { firstLabel: "نوع الموقع", firstOptions: ["موقع شركة", "متجر إلكتروني", "SaaS Dashboard", "صفحة هبوط", "منصة محتوى"], secondLabel: "أسلوب التصميم", secondOptions: ["Minimal فاخر", "تقني مستقبلي", "تحريري أنيق", "تجاري عالي التحويل"] },
  games: { firstLabel: "نوع اللعبة", firstOptions: ["مغامرات", "أكشن", "رعب", "استراتيجية", "ألغاز", "RPG"], secondLabel: "المنصة", secondOptions: ["PC", "Mobile", "Web", "Console"] },
  cinema: { firstLabel: "نوع العمل", firstOptions: ["فيلم قصير", "فيلم طويل", "إعلان سينمائي", "مشهد مستقل"], secondLabel: "النوع السينمائي", secondOptions: ["رعب", "خيال علمي", "دراما", "إثارة", "فانتازيا"] },
  series: { firstLabel: "صيغة المسلسل", firstOptions: ["مسلسل قصير", "مسلسل تلفزيوني", "ويب سيريز", "أنيميشن"], secondLabel: "النوع الدرامي", secondOptions: ["رعب", "دراما", "غموض", "كوميديا", "خيال علمي"] }
};
const config: Record<Studio, { title: string; promptLabel: string; placeholder: string; projectType: string; icon: typeof Code2 }> = {
  coding: { title: "استوديو البرمجة والتكويد", promptLabel: "المهمة البرمجية", placeholder: "صف الوظيفة أو المشكلة البرمجية، اللغة والإطار المطلوبين والنتيجة...", projectType: "code", icon: Code2 },
  software: { title: "استوديو إنشاء البرامج والأنظمة", promptLabel: "وصف البرنامج أو النظام", placeholder: "صف البرنامج، المستخدمين، الشاشات، الصلاحيات، قاعدة البيانات والوظائف...", projectType: "software", icon: Code2 },
  web: { title: "استوديو المواقع والتطبيقات", promptLabel: "وصف الموقع أو التطبيق", placeholder: "صف الموقع أو التطبيق الذي تريد بناءه، الصفحات والوظائف والتصميم...", projectType: "web", icon: Code2 },
  games: { title: "استوديو الألعاب", promptLabel: "فكرة اللعبة", placeholder: "صف نوع اللعبة والعالم والشخصيات وطريقة اللعب والمنصات...", projectType: "game", icon: Gamepad2 },
  cinema: { title: "استوديو السينما والأفلام", promptLabel: "فكرة الفيلم", placeholder: "اكتب فكرة الفيلم والشخصيات والجو والمدة والمشاهد المطلوبة...", projectType: "film", icon: Clapperboard },
  series: { title: "استوديو المسلسلات", promptLabel: "فكرة المسلسل", placeholder: "صف عالم المسلسل والشخصيات وعدد الحلقات ونوع الدراما...", projectType: "series", icon: Film }
};

const copy = {
 en:{kicker:"AI-ASSISTED CREATION",intro:"Describe your idea, choose an engine, and generate a detailed draft you can save.",engine:"AI engine",engineHint:"The selected provider key must be configured",creating:"Generating content...",create:"Generate content",saveLogin:"Sign in to save this project.",saveError:"Could not save project: ",saved:"Result saved to your account projects.",generated:"Content generated. Review it, then save it as a project.",generic:"An error occurred during generation.",result:"Result",savedButton:"Saved",saveProject:"Save as project",myProjects:"View my projects",foot:"This studio creates text content, plans, and prototypes. Creating runnable files or publishing them requires additional steps.",projectSettings:"Project settings",coding:{title:"Coding studio",promptLabel:"Coding task",placeholder:"Describe the feature or coding issue, required language and framework, and expected result..."},software:{title:"Software & systems studio",promptLabel:"Software or system description",placeholder:"Describe the product, users, screens, permissions, database, and features..."},web:{title:"Websites & apps studio",promptLabel:"Website or app description",placeholder:"Describe the website or app, its pages, features, and design..."},games:{title:"Game studio",promptLabel:"Game concept",placeholder:"Describe the game genre, world, characters, gameplay, and platforms..."},cinema:{title:"Film & cinema studio",promptLabel:"Film concept",placeholder:"Describe the film idea, characters, atmosphere, duration, and scenes..."},series:{title:"Series studio",promptLabel:"Series concept",placeholder:"Describe the series world, characters, episode count, and genre..."}},
 ar:{kicker:"إنشاء بمساعدة الذكاء الاصطناعي",intro:"اكتب الفكرة، اختر المحرك، ثم أنشئ مسودة مفصلة قابلة للحفظ.",engine:"محرك الذكاء الاصطناعي",engineHint:"يلزم ربط مفتاح المحرك المختار",creating:"جارٍ إنشاء المحتوى...",create:"إنشاء المحتوى",saveLogin:"سجّل الدخول لحفظ المشروع.",saveError:"تعذر حفظ المشروع: ",saved:"تم حفظ النتيجة ضمن مشاريع حسابك.",generated:"تم إنشاء المحتوى. راجعه ثم احفظه كمشروع.",generic:"حدث خطأ أثناء الإنشاء.",result:"النتيجة",savedButton:"تم الحفظ",saveProject:"حفظ كمشروع",myProjects:"عرض مشاريعي",foot:"ينشئ هذا الاستوديو محتوى وخططاً ونماذج أولية نصية. إنشاء ملفات قابلة للتشغيل أو نشرها يحتاج خطوات إضافية.",projectSettings:"إعدادات المشروع",coding:{title:"استوديو البرمجة والتكويد",promptLabel:"المهمة البرمجية",placeholder:"صف الوظيفة أو المشكلة البرمجية، اللغة والإطار المطلوبين والنتيجة..."},software:{title:"استوديو إنشاء البرامج والأنظمة",promptLabel:"وصف البرنامج أو النظام",placeholder:"صف البرنامج، المستخدمين، الشاشات، الصلاحيات، قاعدة البيانات والوظائف..."},web:{title:"استوديو المواقع والتطبيقات",promptLabel:"وصف الموقع أو التطبيق",placeholder:"صف الموقع أو التطبيق الذي تريد بناءه، الصفحات والوظائف والتصميم..."},games:{title:"استوديو الألعاب",promptLabel:"فكرة اللعبة",placeholder:"صف نوع اللعبة والعالم والشخصيات وطريقة اللعب والمنصات..."},cinema:{title:"استوديو السينما والأفلام",promptLabel:"فكرة الفيلم",placeholder:"اكتب فكرة الفيلم والشخصيات والجو والمدة والمشاهد المطلوبة..."},series:{title:"استوديو المسلسلات",promptLabel:"فكرة المسلسل",placeholder:"صف عالم المسلسل والشخصيات وعدد الحلقات ونوع الدراما..."}},
 fr:{kicker:"CRÉATION ASSISTÉE PAR IA",intro:"Décrivez votre idée, choisissez un moteur et créez un brouillon détaillé à enregistrer.",engine:"Moteur IA",engineHint:"La clé du fournisseur sélectionné doit être configurée",creating:"Génération du contenu...",create:"Générer le contenu",saveLogin:"Connectez-vous pour enregistrer ce projet.",saveError:"Impossible d’enregistrer le projet : ",saved:"Résultat enregistré dans vos projets.",generated:"Contenu généré. Vérifiez-le puis enregistrez-le comme projet.",generic:"Une erreur s’est produite pendant la génération.",result:"Résultat",savedButton:"Enregistré",saveProject:"Enregistrer comme projet",myProjects:"Voir mes projets",foot:"Ce studio crée du texte, des plans et des prototypes. La création de fichiers exécutables ou leur publication nécessite des étapes supplémentaires.",projectSettings:"Paramètres du projet",coding:{title:"Studio de programmation",promptLabel:"Tâche de programmation",placeholder:"Décrivez la fonctionnalité ou le problème, le langage et le framework requis, ainsi que le résultat attendu..."},software:{title:"Studio logiciels et systèmes",promptLabel:"Description du logiciel ou système",placeholder:"Décrivez le produit, les utilisateurs, les écrans, les autorisations, la base de données et les fonctions..."},web:{title:"Studio sites et applications",promptLabel:"Description du site ou de l’application",placeholder:"Décrivez le site ou l’application, ses pages, ses fonctions et son design..."},games:{title:"Studio de jeux",promptLabel:"Concept du jeu",placeholder:"Décrivez le genre, le monde, les personnages, le gameplay et les plateformes..."},cinema:{title:"Studio cinéma et films",promptLabel:"Concept du film",placeholder:"Décrivez l’idée, les personnages, l’ambiance, la durée et les scènes..."},series:{title:"Studio de séries",promptLabel:"Concept de la série",placeholder:"Décrivez l’univers, les personnages, le nombre d’épisodes et le genre..."}},
 es:{kicker:"CREACIÓN ASISTIDA POR IA",intro:"Describe tu idea, elige un motor y genera un borrador detallado que puedas guardar.",engine:"Motor de IA",engineHint:"Debe configurarse la clave del proveedor seleccionado",creating:"Generando contenido...",create:"Generar contenido",saveLogin:"Inicia sesión para guardar este proyecto.",saveError:"No se pudo guardar el proyecto: ",saved:"Resultado guardado en los proyectos de tu cuenta.",generated:"Contenido generado. Revísalo y guárdalo como proyecto.",generic:"Ocurrió un error durante la generación.",result:"Resultado",savedButton:"Guardado",saveProject:"Guardar como proyecto",myProjects:"Ver mis proyectos",foot:"Este estudio crea contenido de texto, planes y prototipos. Crear archivos ejecutables o publicarlos requiere pasos adicionales.",projectSettings:"Configuración del proyecto",coding:{title:"Estudio de programación",promptLabel:"Tarea de programación",placeholder:"Describe la función o el problema, el lenguaje y framework necesarios y el resultado esperado..."},software:{title:"Estudio de software y sistemas",promptLabel:"Descripción del software o sistema",placeholder:"Describe el producto, usuarios, pantallas, permisos, base de datos y funciones..."},web:{title:"Estudio web y aplicaciones",promptLabel:"Descripción del sitio o aplicación",placeholder:"Describe el sitio o aplicación, sus páginas, funciones y diseño..."},games:{title:"Estudio de videojuegos",promptLabel:"Concepto del juego",placeholder:"Describe el género, mundo, personajes, jugabilidad y plataformas..."},cinema:{title:"Estudio de cine y películas",promptLabel:"Concepto de la película",placeholder:"Describe la idea, personajes, ambiente, duración y escenas..."},series:{title:"Estudio de series",promptLabel:"Concepto de la serie",placeholder:"Describe el universo, personajes, número de episodios y género..."}},
 de:{kicker:"KI-UNTERSTÜTZTE ERSTELLUNG",intro:"Beschreibe deine Idee, wähle eine Engine und erstelle einen detaillierten Entwurf zum Speichern.",engine:"KI-Engine",engineHint:"Der Schlüssel des ausgewählten Anbieters muss eingerichtet sein",creating:"Inhalt wird erstellt...",create:"Inhalt erstellen",saveLogin:"Melde dich an, um dieses Projekt zu speichern.",saveError:"Projekt konnte nicht gespeichert werden: ",saved:"Ergebnis in deinen Kontoprojekten gespeichert.",generated:"Inhalt erstellt. Prüfe ihn und speichere ihn als Projekt.",generic:"Bei der Erstellung ist ein Fehler aufgetreten.",result:"Ergebnis",savedButton:"Gespeichert",saveProject:"Als Projekt speichern",myProjects:"Meine Projekte ansehen",foot:"Dieses Studio erstellt Texte, Pläne und Prototypen. Ausführbare Dateien oder deren Veröffentlichung erfordern zusätzliche Schritte.",projectSettings:"Projekteinstellungen",coding:{title:"Coding-Studio",promptLabel:"Programmieraufgabe",placeholder:"Beschreibe die Funktion oder den Fehler, die gewünschte Sprache und das Framework sowie das erwartete Ergebnis..."},software:{title:"Software- und Systemstudio",promptLabel:"Software- oder Systembeschreibung",placeholder:"Beschreibe Produkt, Nutzer, Bildschirme, Berechtigungen, Datenbank und Funktionen..."},web:{title:"Web- und App-Studio",promptLabel:"Website- oder App-Beschreibung",placeholder:"Beschreibe Website oder App, Seiten, Funktionen und Design..."},games:{title:"Game-Studio",promptLabel:"Spielkonzept",placeholder:"Beschreibe Genre, Welt, Figuren, Gameplay und Plattformen..."},cinema:{title:"Film- und Kinostudio",promptLabel:"Filmkontzept",placeholder:"Beschreibe Filmidee, Figuren, Atmosphäre, Dauer und Szenen..."},series:{title:"Serienstudio",promptLabel:"Serienkonzept",placeholder:"Beschreibe Serienwelt, Figuren, Episodenanzahl und Genre..."}}
} as const;
const localizedSettings = {
 en:{coding:{firstLabel:"Programming language",firstOptions:["TypeScript","JavaScript","Python","Java","C#","Go","Rust"],secondLabel:"Task type",secondOptions:["Build a new feature","Fix bugs","Review and improve","Tests and security"]},software:{firstLabel:"Product type",firstOptions:["Web application","Desktop application","Mobile application","Internal business system","API and backend services"],secondLabel:"Solution level",secondOptions:["Prototype","MVP","Production-ready product"]},web:{firstLabel:"Website type",firstOptions:["Company website","Online store","SaaS dashboard","Landing page","Content platform"],secondLabel:"Design style",secondOptions:["Premium minimal","Futuristic tech","Elegant editorial","High-conversion commerce"]},games:{firstLabel:"Game genre",firstOptions:["Adventure","Action","Horror","Strategy","Puzzle","RPG"],secondLabel:"Platform",secondOptions:["PC","Mobile","Web","Console"]},cinema:{firstLabel:"Work type",firstOptions:["Short film","Feature film","Cinematic ad","Standalone scene"],secondLabel:"Film genre",secondOptions:["Horror","Science fiction","Drama","Thriller","Fantasy"]},series:{firstLabel:"Series format",firstOptions:["Mini-series","TV series","Web series","Animation"],secondLabel:"Drama genre",secondOptions:["Horror","Drama","Mystery","Comedy","Science fiction"]}},
 fr:{coding:{firstLabel:"Langage de programmation",firstOptions:["TypeScript","JavaScript","Python","Java","C#","Go","Rust"],secondLabel:"Type de tâche",secondOptions:["Créer une fonctionnalité","Corriger des bugs","Réviser et améliorer","Tests et sécurité"]},software:{firstLabel:"Type de produit",firstOptions:["Application web","Application de bureau","Application mobile","Système interne d’entreprise","API et services backend"],secondLabel:"Niveau de solution",secondOptions:["Prototype","MVP","Produit prêt pour la production"]},web:{firstLabel:"Type de site",firstOptions:["Site d’entreprise","Boutique en ligne","Tableau de bord SaaS","Page d’accueil","Plateforme de contenu"],secondLabel:"Style de design",secondOptions:["Minimal premium","Technologie futuriste","Éditorial élégant","Commerce à forte conversion"]},games:{firstLabel:"Genre du jeu",firstOptions:["Aventure","Action","Horreur","Stratégie","Puzzle","RPG"],secondLabel:"Plateforme",secondOptions:["PC","Mobile","Web","Console"]},cinema:{firstLabel:"Type d’œuvre",firstOptions:["Court métrage","Long métrage","Publicité cinéma","Scène indépendante"],secondLabel:"Genre cinéma",secondOptions:["Horreur","Science-fiction","Drame","Thriller","Fantaisie"]},series:{firstLabel:"Format de série",firstOptions:["Mini-série","Série TV","Web-série","Animation"],secondLabel:"Genre dramatique",secondOptions:["Horreur","Drame","Mystère","Comédie","Science-fiction"]}},
 es:{coding:{firstLabel:"Lenguaje de programación",firstOptions:["TypeScript","JavaScript","Python","Java","C#","Go","Rust"],secondLabel:"Tipo de tarea",secondOptions:["Crear una función","Corregir errores","Revisar y mejorar","Pruebas y seguridad"]},software:{firstLabel:"Tipo de producto",firstOptions:["Aplicación web","Aplicación de escritorio","Aplicación móvil","Sistema interno empresarial","API y servicios backend"],secondLabel:"Nivel de solución",secondOptions:["Prototipo","MVP","Producto listo para producción"]},web:{firstLabel:"Tipo de sitio",firstOptions:["Web corporativa","Tienda online","Panel SaaS","Página de destino","Plataforma de contenido"],secondLabel:"Estilo de diseño",secondOptions:["Minimalista premium","Tecnología futurista","Editorial elegante","Comercio de alta conversión"]},games:{firstLabel:"Género del juego",firstOptions:["Aventura","Acción","Terror","Estrategia","Rompecabezas","RPG"],secondLabel:"Plataforma",secondOptions:["PC","Móvil","Web","Consola"]},cinema:{firstLabel:"Tipo de obra",firstOptions:["Cortometraje","Largometraje","Anuncio cinematográfico","Escena independiente"],secondLabel:"Género cinematográfico",secondOptions:["Terror","Ciencia ficción","Drama","Suspense","Fantasía"]},series:{firstLabel:"Formato de serie",firstOptions:["Miniserie","Serie de televisión","Webserie","Animación"],secondLabel:"Género dramático",secondOptions:["Terror","Drama","Misterio","Comedia","Ciencia ficción"]}},
 de:{coding:{firstLabel:"Programmiersprache",firstOptions:["TypeScript","JavaScript","Python","Java","C#","Go","Rust"],secondLabel:"Aufgabentyp",secondOptions:["Neue Funktion entwickeln","Fehler beheben","Überprüfen und verbessern","Tests und Sicherheit"]},software:{firstLabel:"Produkttyp",firstOptions:["Webanwendung","Desktop-Anwendung","Mobile App","Internes Unternehmenssystem","API und Backend-Dienste"],secondLabel:"Lösungsniveau",secondOptions:["Prototyp","MVP","Produktionsreifes Produkt"]},web:{firstLabel:"Website-Typ",firstOptions:["Unternehmenswebsite","Online-Shop","SaaS-Dashboard","Landingpage","Content-Plattform"],secondLabel:"Designstil",secondOptions:["Premium minimalistisch","Futuristische Technik","Elegantes Editorial","Conversion-orientierter Handel"]},games:{firstLabel:"Spielgenre",firstOptions:["Abenteuer","Action","Horror","Strategie","Rätsel","RPG"],secondLabel:"Plattform",secondOptions:["PC","Mobil","Web","Konsole"]},cinema:{firstLabel:"Werktyp",firstOptions:["Kurzfilm","Spielfilm","Kinowerbung","Einzelszene"],secondLabel:"Filmgenre",secondOptions:["Horror","Science-Fiction","Drama","Thriller","Fantasy"]},series:{firstLabel:"Serienformat",firstOptions:["Miniserie","Fernsehserie","Webserie","Animation"],secondLabel:"Drama-Genre",secondOptions:["Horror","Drama","Mystery","Komödie","Science-Fiction"]}}
} as const;
export default function CreativeStudio({ studio }: { studio: Studio }) {
  const { locale } = useNexoraLocale();
  const t = copy[locale];
  const localized = locale === "ar" ? null : localizedSettings[locale as "en" | "fr" | "es" | "de"][studio];
  const settings = localized || studioSettings[studio];
  const item = { ...config[studio], ...(t[studio] as Partial<(typeof config)[Studio]>) };
  const Icon = item.icon;
  const [prompt, setPrompt] = useState("");
  const [settingOne, setSettingOne] = useState(settings.firstOptions[0]);
  const [settingTwo, setSettingTwo] = useState(settings.secondOptions[0]);
  const [provider, setProvider] = useState<"openai" | "anthropic" | "google" | "mistral" | "deepseek" | "groq" | "xai" | "cohere" | "together" | "fireworks">("openai");
  const [result, setResult] = useState("");
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [saved, setSaved] = useState(false);
  const [pendingRequestId, setPendingRequestId] = useState<string | null>(null);

  useEffect(() => { setSettingOne(settings.firstOptions[0]); setSettingTwo(settings.secondOptions[0]); setPendingRequestId(null); }, [locale, studio, settings.firstOptions, settings.secondOptions]);

  async function generate() {
    if (!prompt.trim() || busy) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) { setNotice(t.generic); return; }
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) { setNotice(t.saveLogin); return; }
    const requestId = pendingRequestId || crypto.randomUUID();
    setPendingRequestId(requestId);
    setBusy(true); setNotice(""); setResult(""); setSaved(false);
    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
        body: JSON.stringify({ provider, studio, idempotencyKey: requestId, messages: [{ role: "user", content: `${prompt}\n\nإعدادات المشروع:\n${settings.firstLabel}: ${settingOne}\n${settings.secondLabel}: ${settingTwo}\nقدّم نتيجة منظمة وعملية ومناسبة لهذه الإعدادات.` }] })
      });
      const data = await response.json();
      if (!response.ok) {
        if (data.retryWithNewKey === true || response.status >= 500) setPendingRequestId(null);
        throw new Error(data.error || t.generic);
      }
      setPendingRequestId(null);
      setResult(data.answer);
      setNotice(t.generated);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : t.generic);
    } finally { setBusy(false); }
  }

  async function saveProject() {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !result) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setNotice(t.saveLogin); return; }
    setSaving(true); setNotice("");
    const { error } = await supabase.from("projects").insert({
      owner_id: user.id,
      name: item.title + " — " + new Date().toLocaleDateString(locale),
      description: prompt.slice(0, 500),
      project_type: item.projectType,
      content: { prompt, result, provider }
    });
    if (error) setNotice(t.saveError + error.message);
    else { setSaved(true); setNotice(t.saved); }
    setSaving(false);
  }

  return <section className={`creative-studio-panel creative-studio-${studio}`}>
    <div className="image-studio-head"><div><span className="section-kicker">{t.kicker}</span><h3>{item.title}</h3><p>{t.intro}</p></div><span><Icon size={22} /></span></div>
    <div className="creative-studio-options">
      <label>{settings.firstLabel}<select value={settingOne} onChange={(e) => { setSettingOne(e.target.value); setPendingRequestId(null); }} disabled={busy}>{settings.firstOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
      <label>{settings.secondLabel}<select value={settingTwo} onChange={(e) => { setSettingTwo(e.target.value); setPendingRequestId(null); }} disabled={busy}>{settings.secondOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
    </div>
    <label className="image-prompt-label">{item.promptLabel}<textarea value={prompt} onChange={(e) => { setPrompt(e.target.value); setPendingRequestId(null); }} rows={5} placeholder={item.placeholder} /></label>
    <div className="creative-controls"><label>{t.engine}<select value={provider} onChange={(e) => { setProvider(e.target.value as typeof provider); setPendingRequestId(null); }} disabled={busy}><option value="openai">OpenAI</option><option value="anthropic">Claude</option><option value="google">Gemini</option><option value="mistral">Mistral</option><option value="deepseek">DeepSeek</option><option value="groq">Groq</option><option value="xai">Grok (xAI)</option><option value="cohere">Cohere</option><option value="together">Together AI</option><option value="fireworks">Fireworks AI</option></select></label><span>{t.engineHint}</span></div>
    <button className="image-generate-btn" onClick={() => void generate()} disabled={busy || !prompt.trim()}>{busy ? <LoaderCircle size={17} className="spin" /> : <Sparkles size={17} />}{busy ? t.creating : t.create}</button>
    {notice && <p className="image-studio-notice" role="status">{notice}</p>}
    {result && <div className="creative-result"><div className="creative-result-head"><b>{t.result}</b><button onClick={() => void saveProject()} disabled={saving || saved}>{saving ? <LoaderCircle size={15} className="spin" /> : <Save size={15} />}{saved ? t.savedButton : t.saveProject}</button></div><pre>{result}</pre>{saved && <Link href="/projects">{t.myProjects}</Link>}</div>}
    <p className="image-studio-foot">{t.foot}</p>
  </section>;
}
