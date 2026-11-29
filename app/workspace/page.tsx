"use client";

import { useMemo, useState } from "react";
import StudioWorkspace from "../components/studio-workspace";
import AccountControl from "../components/account-control";
import Link from "next/link";
import {
  ArrowLeft, AudioLines, Bell, Blocks, Bot, Check, ChevronLeft, Clapperboard,
  Code2, Film, Gamepad2, Image as ImageIcon, LayoutDashboard, Menu,
  Search, Settings2, ShieldCheck, WandSparkles, Video, X, FolderOpen,
  Layers3, Zap, Command, CircleHelp
} from "lucide-react";

const baseStudios = [
  { id: "coding", title: "استوديو البرمجة والتكويد", desc: "اكتب الكود، أصلح الأخطاء، وابنِ الحلول البرمجية.", icon: Code2, color: "violet", tag: "برمجة وتطوير" },
  { id: "software", title: "استوديو إنشاء البرامج والأنظمة", desc: "صمّم البرامج والأنظمة وقواعد البيانات وواجهاتها.", icon: Blocks, color: "blue", tag: "هندسة الأنظمة" },
  { id: "web", title: "استوديو المواقع والتطبيقات", desc: "ابنِ مواقع وتطبيقات متكاملة من وصف بسيط.", icon: Code2, color: "violet", tag: "إنشاء وتطوير" },
  { id: "games", title: "استوديو الألعاب", desc: "صمّم عوالم وشخصيات وتجارب تفاعلية.", icon: Gamepad2, color: "blue", tag: "تجارب تفاعلية" },
  { id: "images", title: "استوديو الصور", desc: "أنشئ الصور، حرّرها، وحسّن تفاصيلها.", icon: ImageIcon, color: "pink", tag: "صورة وتصميم" },
  { id: "videos", title: "استوديو الفيديو", desc: "حوّل النصوص والأفكار إلى فيديو.", icon: Video, color: "cyan", tag: "فيديو ذكي" },
  { id: "cinema", title: "استوديو السينما والأفلام", desc: "خطّط المشاهد واللقطات والأفلام.", icon: Clapperboard, color: "amber", tag: "إنتاج سينمائي" },
  { id: "series", title: "استوديو المسلسلات", desc: "طوّر الحلقات والشخصيات والسيناريو.", icon: Film, color: "rose", tag: "سرد قصصي" },
  { id: "audio", title: "استوديو الصوت", desc: "أنشئ التعليق الصوتي والمؤثرات والموسيقى.", icon: AudioLines, color: "green", tag: "صوت وموسيقى" },
  { id: "assistant", title: "المساعد الذكي", desc: "اسأل، خطّط، حلّل وابدأ أي مشروع.", icon: Bot, color: "indigo", tag: "مساعد متعدد المهام" }
];

type Locale = "en" | "ar" | "fr" | "es" | "de";
const copy = {
 en:{overview:"Overview",myProjects:"My projects",cloudFiles:"Cloud files",models:"Model library",activity:"Activity log",upgrade:"Upgrade your experience",upgradeDesc:"Discover Pro features and higher usage limits.",plans:"Explore plans",settings:"Settings",admin:"Admin console",workspace:"Workspace",search:"Search tools...",heroEyebrow:"An integrated AI creative platform",heroTitle:"From idea to",heroAccent:"execution.",heroTitle2:"Every tool in one workspace.",heroDesc:"Create websites, images, videos, games, and creative projects in one workspace designed for greater control and a smoother workflow.",explore:"Explore studios",trust1:"One unified workspace",trust2:"Your projects in one place",trust3:"Multiple engines, when configured",startHere:"START HERE",promptTitle:"What would you like to create today?",promptDesc:"Describe your idea and we’ll help you choose the right workspace.",promptPlaceholder:"Describe your idea... e.g. Create a cinematic ad for a new product",startCreate:"Start creating",writeFirst:"Write your idea first, then get started.",toolsSpace:"YOUR CREATIVE TOOLS",studios:"NEXORA Studios",studiosDesc:"Every creative discipline has its own dedicated space and tools.",searchStudio:"Search studios...",openStudio:"Open studio",empty:"No studio found. Try another search.",bottomTitle:"One workspace. A clearer workflow.",bottomDesc:"Your projects and drafts are saved to your account when account and storage services are configured. Generation availability depends on AI engine setup and testing.",footer:"Designed to expand creative possibilities",help:"Help & settings",language:"Language",visual:"Visual creation",video:"Video studio",all:"All studios",suggestions:["Create an online store website","Design a fantasy game character","Write a short video ad concept"],studiosData:[["Coding studio","Write code, fix bugs, and build software solutions.","Code & development"],["Software & systems studio","Design software, systems, databases, and interfaces.","Systems engineering"],["Websites & apps studio","Build complete websites and apps from a simple description.","Build & develop"],["Game studio","Design worlds, characters, and interactive experiences.","Interactive worlds"],["Image studio","Create, edit, and refine images.","Image & design"],["Video studio","Turn scripts and ideas into video.","AI video"],["Film & cinema studio","Plan scenes, shots, and films.","Film production"],["Series studio","Develop episodes, characters, and screenplays.","Storytelling"],["Audio studio","Create voiceovers, sound effects, and music.","Audio & music"],["AI assistant","Ask, plan, analyze, and start any project.","Multi-purpose assistant"]]},
 ar:{overview:"نظرة عامة",myProjects:"مشاريعي",cloudFiles:"ملفاتي السحابية",models:"مكتبة المحركات",activity:"سجل العمليات",upgrade:"ارتقِ بتجربتك",upgradeDesc:"اكتشف مزايا Pro وحدود الاستخدام الأعلى.",plans:"استكشف الخطط",settings:"الإعدادات",admin:"لوحة الإدارة",workspace:"مساحة العمل",search:"ابحث عن أداة...",heroEyebrow:"منصة إبداع متكاملة بالذكاء الاصطناعي",heroTitle:"من الفكرة إلى",heroAccent:"الإنجاز.",heroTitle2:"كل أدواتك في مساحة واحدة.",heroDesc:"أنشئ مواقع وصوراً وفيديو وألعاباً ومشاريع إبداعية عبر مساحة عمل واحدة مصممة لتمنحك تحكماً أكبر وسير عمل أكثر سلاسة.",explore:"استكشف الاستوديوهات",trust1:"مساحة عمل موحدة",trust2:"مشاريعك في مكان واحد",trust3:"محركات متعددة حسب الإعداد",startHere:"ابدأ من هنا",promptTitle:"ما الذي تريد إنجازه اليوم؟",promptDesc:"اكتب فكرتك وسنساعدك في اختيار مساحة العمل المناسبة.",promptPlaceholder:"صف فكرتك بالتفصيل... مثلاً: أريد إنشاء إعلان سينمائي لمنتج جديد",startCreate:"ابدأ الإنشاء",writeFirst:"اكتب فكرتك أولاً، ثم ابدأ.",toolsSpace:"مساحة أدواتك",studios:"استوديوهات NEXORA",studiosDesc:"كل تخصص إبداعي له مساحة وأدوات مخصصة.",searchStudio:"ابحث عن استوديو...",openStudio:"افتح الاستوديو",empty:"لم نعثر على استوديو بهذا الاسم. جرّب بحثاً آخر.",bottomTitle:"مساحة واحدة. سير عمل أكثر وضوحاً.",bottomDesc:"تُحفظ مشاريعك ومسوداتك ضمن حسابك عند تفعيل خدمات الحساب والتخزين. توفر التوليد يعتمد على إعداد واختبار محركات الذكاء الاصطناعي.",footer:"صُممت لتوسيع آفاق الإبداع",help:"المساعدة والإعدادات",language:"اللغة",visual:"إنشاء بصري",video:"استوديو الفيديو",all:"كل الاستوديوهات",suggestions:["أنشئ موقعاً لمتجر إلكتروني","صمّم شخصية لعبة خيالية","اكتب فكرة إعلان فيديو قصير"],studiosData:[["استوديو البرمجة والتكويد","اكتب الكود، أصلح الأخطاء، وابنِ الحلول البرمجية.","برمجة وتطوير"],["استوديو إنشاء البرامج والأنظمة","صمّم البرامج والأنظمة وقواعد البيانات وواجهاتها.","هندسة الأنظمة"],["استوديو المواقع والتطبيقات","ابنِ مواقع وتطبيقات متكاملة من وصف بسيط.","إنشاء وتطوير"],["استوديو الألعاب","صمّم عوالم وشخصيات وتجارب تفاعلية.","تجارب تفاعلية"],["استوديو الصور","أنشئ الصور، حرّرها، وحسّن تفاصيلها.","صورة وتصميم"],["استوديو الفيديو","حوّل النصوص والأفكار إلى فيديو.","فيديو ذكي"],["استوديو السينما والأفلام","خطّط المشاهد واللقطات والأفلام.","إنتاج سينمائي"],["استوديو المسلسلات","طوّر الحلقات والشخصيات والسيناريو.","سرد قصصي"],["استوديو الصوت","أنشئ التعليق الصوتي والمؤثرات والموسيقى.","صوت وموسيقى"],["المساعد الذكي","اسأل، خطّط، حلّل وابدأ أي مشروع.","مساعد متعدد المهام"]]},
 fr:{overview:"Vue d’ensemble",myProjects:"Mes projets",cloudFiles:"Fichiers cloud",models:"Bibliothèque de modèles",activity:"Historique",upgrade:"Améliorez votre expérience",upgradeDesc:"Découvrez les avantages Pro et des limites plus élevées.",plans:"Voir les offres",settings:"Paramètres",admin:"Console admin",workspace:"Espace de travail",search:"Rechercher un outil...",heroEyebrow:"Une plateforme créative IA intégrée",heroTitle:"De l’idée à",heroAccent:"la réalisation.",heroTitle2:"Tous vos outils dans un espace.",heroDesc:"Créez des sites, images, vidéos, jeux et projets créatifs dans un espace conçu pour plus de contrôle et un flux de travail fluide.",explore:"Explorer les studios",trust1:"Un espace unifié",trust2:"Vos projets au même endroit",trust3:"Plusieurs moteurs selon la configuration",startHere:"COMMENCER ICI",promptTitle:"Que souhaitez-vous créer aujourd’hui ?",promptDesc:"Décrivez votre idée et nous vous aiderons à choisir le bon espace.",promptPlaceholder:"Décrivez votre idée... ex. une publicité cinématographique pour un nouveau produit",startCreate:"Commencer",writeFirst:"Décrivez d’abord votre idée.",toolsSpace:"VOS OUTILS CRÉATIFS",studios:"Studios NEXORA",studiosDesc:"Chaque discipline créative dispose de son espace et de ses outils.",searchStudio:"Rechercher un studio...",openStudio:"Ouvrir le studio",empty:"Aucun studio trouvé. Essayez une autre recherche.",bottomTitle:"Un espace. Un flux de travail plus clair.",bottomDesc:"Vos projets et brouillons sont enregistrés lorsque les services de compte et de stockage sont configurés. La génération dépend de la configuration et des tests des moteurs IA.",footer:"Conçu pour élargir les possibilités créatives",help:"Aide et paramètres",language:"Langue",visual:"Création visuelle",video:"Studio vidéo",all:"Tous les studios",suggestions:["Créer un site de boutique en ligne","Concevoir un personnage de jeu fantastique","Écrire un concept de publicité vidéo courte"],studiosData:[["Studio de programmation","Écrivez du code, corrigez les bugs et créez des solutions.","Code et développement"],["Studio logiciels et systèmes","Concevez logiciels, systèmes, bases de données et interfaces.","Ingénierie système"],["Studio sites et applications","Créez des sites et applications à partir d’une simple description.","Création et développement"],["Studio de jeux","Concevez des mondes, personnages et expériences interactives.","Mondes interactifs"],["Studio d’images","Créez, modifiez et améliorez des images.","Image et design"],["Studio vidéo","Transformez textes et idées en vidéos.","Vidéo IA"],["Studio cinéma","Planifiez scènes, plans et films.","Production cinéma"],["Studio séries","Développez épisodes, personnages et scénarios.","Narration"],["Studio audio","Créez voix off, effets sonores et musique.","Audio et musique"],["Assistant IA","Posez des questions, planifiez et lancez vos projets.","Assistant polyvalent"]]},
 es:{overview:"Resumen",myProjects:"Mis proyectos",cloudFiles:"Archivos en la nube",models:"Biblioteca de modelos",activity:"Actividad",upgrade:"Mejora tu experiencia",upgradeDesc:"Descubre las ventajas Pro y límites de uso más altos.",plans:"Ver planes",settings:"Configuración",admin:"Panel de administración",workspace:"Espacio de trabajo",search:"Buscar herramientas...",heroEyebrow:"Plataforma creativa integral con IA",heroTitle:"De la idea a",heroAccent:"la realidad.",heroTitle2:"Todas tus herramientas en un espacio.",heroDesc:"Crea sitios web, imágenes, vídeos, juegos y proyectos creativos en un espacio diseñado para ofrecer más control y un flujo de trabajo fluido.",explore:"Explorar estudios",trust1:"Un espacio unificado",trust2:"Tus proyectos en un solo lugar",trust3:"Varios motores según la configuración",startHere:"EMPIEZA AQUÍ",promptTitle:"¿Qué quieres crear hoy?",promptDesc:"Describe tu idea y te ayudaremos a elegir el espacio adecuado.",promptPlaceholder:"Describe tu idea... por ejemplo, un anuncio cinematográfico para un producto nuevo",startCreate:"Empezar a crear",writeFirst:"Escribe tu idea primero.",toolsSpace:"TUS HERRAMIENTAS CREATIVAS",studios:"Estudios NEXORA",studiosDesc:"Cada disciplina creativa tiene su propio espacio y herramientas.",searchStudio:"Buscar estudios...",openStudio:"Abrir estudio",empty:"No encontramos estudios. Prueba otra búsqueda.",bottomTitle:"Un espacio. Un flujo de trabajo más claro.",bottomDesc:"Tus proyectos y borradores se guardan cuando los servicios de cuenta y almacenamiento están configurados. La generación depende de la configuración y las pruebas de los motores de IA.",footer:"Diseñado para ampliar las posibilidades creativas",help:"Ayuda y configuración",language:"Idioma",visual:"Creación visual",video:"Estudio de vídeo",all:"Todos los estudios",suggestions:["Crear una tienda online","Diseñar un personaje de videojuego fantástico","Escribir una idea para un anuncio de vídeo corto"],studiosData:[["Estudio de programación","Escribe código, corrige errores y crea soluciones.","Código y desarrollo"],["Estudio de software y sistemas","Diseña software, sistemas, bases de datos e interfaces.","Ingeniería de sistemas"],["Estudio web y aplicaciones","Crea sitios y aplicaciones desde una descripción sencilla.","Crear y desarrollar"],["Estudio de juegos","Diseña mundos, personajes y experiencias interactivas.","Mundos interactivos"],["Estudio de imágenes","Crea, edita y mejora imágenes.","Imagen y diseño"],["Estudio de vídeo","Convierte textos e ideas en vídeo.","Vídeo con IA"],["Estudio de cine","Planifica escenas, planos y películas.","Producción cinematográfica"],["Estudio de series","Desarrolla episodios, personajes y guiones.","Narrativa"],["Estudio de audio","Crea locuciones, efectos y música.","Audio y música"],["Asistente de IA","Pregunta, planifica, analiza y empieza proyectos.","Asistente multifunción"]]},
 de:{overview:"Übersicht",myProjects:"Meine Projekte",cloudFiles:"Cloud-Dateien",models:"Modellbibliothek",activity:"Aktivitätsprotokoll",upgrade:"Erweitere dein Erlebnis",upgradeDesc:"Entdecke Pro-Funktionen und höhere Nutzungslimits.",plans:"Tarife ansehen",settings:"Einstellungen",admin:"Admin-Konsole",workspace:"Arbeitsbereich",search:"Tools suchen...",heroEyebrow:"Integrierte kreative KI-Plattform",heroTitle:"Von der Idee zur",heroAccent:"Umsetzung.",heroTitle2:"Alle Tools an einem Ort.",heroDesc:"Erstelle Websites, Bilder, Videos, Spiele und kreative Projekte in einem Arbeitsbereich für mehr Kontrolle und reibungslose Abläufe.",explore:"Studios entdecken",trust1:"Ein einheitlicher Arbeitsbereich",trust2:"Deine Projekte an einem Ort",trust3:"Mehrere Engines je nach Konfiguration",startHere:"HIER STARTEN",promptTitle:"Was möchtest du heute erstellen?",promptDesc:"Beschreibe deine Idee und wir helfen dir, den passenden Arbeitsbereich zu wählen.",promptPlaceholder:"Beschreibe deine Idee... z. B. einen filmischen Werbespot für ein neues Produkt",startCreate:"Erstellung starten",writeFirst:"Schreibe zuerst deine Idee.",toolsSpace:"DEINE KREATIVTOOLS",studios:"NEXORA Studios",studiosDesc:"Jeder kreative Bereich hat einen eigenen Arbeitsbereich und passende Tools.",searchStudio:"Studios suchen...",openStudio:"Studio öffnen",empty:"Kein Studio gefunden. Versuche eine andere Suche.",bottomTitle:"Ein Arbeitsbereich. Ein klarerer Ablauf.",bottomDesc:"Projekte und Entwürfe werden gespeichert, sobald Konto- und Speicherdienste eingerichtet sind. Die Generierung hängt von Einrichtung und Tests der KI-Engines ab.",footer:"Entwickelt, um kreative Möglichkeiten zu erweitern",help:"Hilfe und Einstellungen",language:"Sprache",visual:"Visuelle Erstellung",video:"Video-Studio",all:"Alle Studios",suggestions:["Eine Online-Shop-Website erstellen","Eine Fantasy-Spiel Figur entwerfen","Eine Idee für einen kurzen Video-Spot schreiben"],studiosData:[["Coding-Studio","Schreibe Code, behebe Fehler und entwickle Softwarelösungen.","Code und Entwicklung"],["Software- und Systemstudio","Entwirf Software, Systeme, Datenbanken und Oberflächen.","Systemtechnik"],["Web- und App-Studio","Erstelle Websites und Apps aus einer einfachen Beschreibung.","Erstellen und Entwickeln"],["Game-Studio","Entwirf Welten, Figuren und interaktive Erlebnisse.","Interaktive Welten"],["Bildstudio","Erstelle, bearbeite und verbessere Bilder.","Bild und Design"],["Video-Studio","Verwandle Texte und Ideen in Videos.","KI-Video"],["Filmstudio","Plane Szenen, Einstellungen und Filme.","Filmproduktion"],["Serienstudio","Entwickle Episoden, Figuren und Drehbücher.","Storytelling"],["Audio-Studio","Erstelle Voiceovers, Soundeffekte und Musik.","Audio und Musik"],["KI-Assistent","Frage, plane, analysiere und starte Projekte.","Multifunktionsassistent"]]}
 de:{overview:"Übersicht",myProjects:"Meine Projekte",cloudFiles:"Cloud-Dateien",models:"Modellbibliothek",activity:"Aktivitätsprotokoll",upgrade:"Erweitere dein Erlebnis",upgradeDesc:"Entdecke Pro-Funktionen und höhere Nutzungslimits.",plans:"Tarife ansehen",settings:"Einstellungen",admin:"Admin-Konsole",workspace:"Arbeitsbereich",search:"Tools suchen...",heroEyebrow:"Integrierte kreative KI-Plattform",heroTitle:"Von der Idee zur",heroAccent:"Umsetzung.",heroTitle2:"Alle Tools an einem Ort.",heroDesc:"Erstelle Websites, Bilder, Videos, Spiele und kreative Projekte in einem Arbeitsbereich für mehr Kontrolle und reibungslose Abläufe.",explore:"Studios entdecken",trust1:"Ein einheitlicher Arbeitsbereich",trust2:"Deine Projekte an einem Ort",trust3:"Mehrere Engines je nach Konfiguration",startHere:"HIER STARTEN",promptTitle:"Was möchtest du heute erstellen?",promptDesc:"Beschreibe deine Idee und wir helfen dir, den passenden Arbeitsbereich zu wählen.",promptPlaceholder:"Beschreibe deine Idee... z. B. einen filmischen Werbespot für ein neues Produkt",startCreate:"Erstellung starten",writeFirst:"Schreibe zuerst deine Idee.",toolsSpace:"DEINE KREATIVTOOLS",studios:"NEXORA Studios",studiosDesc:"Jeder kreative Bereich hat einen eigenen Arbeitsbereich und passende Tools.",searchStudio:"Studios suchen...",openStudio:"Studio öffnen",empty:"Kein Studio gefunden. Versuche eine andere Suche.",bottomTitle:"Ein Arbeitsbereich. Ein klarerer Ablauf.",bottomDesc:"Projekte und Entwürfe werden gespeichert, sobald Konto- und Speicherdienste eingerichtet sind. Die Generierung hängt von Einrichtung und Tests der KI-Engines ab.",footer:"Entwickelt, um kreative Möglichkeiten zu erweitern",help:"Hilfe und Einstellungen",language:"Sprache",visual:"Visuelle Erstellung",video:"Video-Studio",all:"Alle Studios",suggestions:["Eine Online-Shop-Website erstellen","Eine Fantasy-Spiel Figur entwerfen","Eine Idee für einen kurzen Video-Spot schreiben"],studiosData:[["Coding-Studio","Schreibe Code, behebe Fehler und entwickle Softwarelösungen.","Code und Entwicklung"],["Software- und Systemstudio","Entwirf Software, Systeme, Datenbanken und Oberflächen.","Systemtechnik"],["Web- und App-Studio","Erstelle Websites und Apps aus einer einfachen Beschreibung.","Erstellen und Entwickeln"],["Game-Studio","Entwirf Welten, Figuren und interaktive Erlebnisse.","Interaktive Welten"],["Bildstudio","Erstelle, bearbeite und verbessere Bilder.","Bild und Design"],["Video-Studio","Verwandle Texte und Ideen in Videos.","KI-Video"],["Filmstudio","Plane Szenen, Einstellungen und Filme.","Filmproduktion"],["Serienstudio","Entwickle Episoden, Figuren und Drehbücher.","Storytelling"],["Audio-Studio","Erstelle Voiceovers, Soundeffekte und Musik.","Audio und Musik"],["KI-Assistent","Frage, plane, analysiere und starte Projekte.","Multifunktionsassistent"]]},} as const;

export default function Home() {
  const [active, setActive] = useState("all");
  const [locale, setLocale] = useState<Locale>("en");
  const t = copy[locale];
  const rtl = locale === "ar";
  const studios = useMemo(() => baseStudios.map((studio, index) => ({ ...studio, title: t.studiosData[index][0], desc: t.studiosData[index][1], tag: t.studiosData[index][2] })), [locale]);
  const suggestions = t.suggestions;
  const [query, setQuery] = useState("");
  const [prompt, setPrompt] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const filtered = useMemo(() => studios.filter((studio) =>
    (active === "all" || studio.id === active) &&
    (studio.title.includes(query) || studio.desc.includes(query))
  ), [active, query, studios]);

  const startStudio = (_title: string, id: string) => {
    window.location.assign(`/studios/${id}`);
  };

  return (
    <main className="nx-shell" dir={rtl ? "rtl" : "ltr"} lang={locale}>
      <aside className={`nx-sidebar ${mobileOpen ? "nx-sidebar-open" : ""}`}>
        <Link href="/workspace" className="nx-brand">
          <span className="nx-brand-mark nx-monogram nx-brand-globe" aria-hidden="true" />
          <span><b>NEXORA <i>AI</i></b><small>CREATIVE INTELLIGENCE</small></span>
          <button className="nx-icon-btn nx-mobile-close" onClick={(event) => { event.preventDefault(); setMobileOpen(false); }} aria-label={t.language}><X size={18} /></button>
        </Link>
        <div className="nx-side-caption">WORKSPACE</div>
        <button className={`nx-nav-item ${active === "all" ? "is-active" : ""}`} onClick={() => { setActive("all"); setMobileOpen(false); }}><LayoutDashboard size={17} /> {t.overview}</button>
        <div className="nx-side-caption">AI STUDIOS</div>
        {studios.map((studio) => {
          const Icon = studio.icon;
          return <button key={studio.id} className={`nx-nav-item ${active === studio.id ? "is-active" : ""}`} onClick={() => { window.location.assign(`/studios/${studio.id}`); setMobileOpen(false); }}><Icon size={17} />{studio.title.replace("استوديو ", "").replace("Studio ", "").replace("studio ", "").replace("Estudio ", "").replace("Estudio de ", "").replace("Studio de ", "")}</button>;
        })}
        <div className="nx-side-caption">YOUR SPACE</div>
        <Link className="nx-nav-item" href="/projects"><FolderOpen size={17} /> {t.myProjects}</Link>
        <Link className="nx-nav-item" href="/files"><Blocks size={17} /> {t.cloudFiles}</Link>
        <Link className="nx-nav-item" href="/models"><Layers3 size={17} /> {t.models}</Link>
        <Link className="nx-nav-item" href="/activity"><Bell size={17} /> {t.activity}</Link>
        <div className="nx-sidebar-bottom">
          <div className="nx-upgrade">
            <div className="nx-upgrade-icon"><Zap size={17} /></div>
            <b>{t.upgrade}</b>
            <p>{t.upgradeDesc}</p>
            <Link href="/pricing">{t.plans} <ArrowLeft size={14} /></Link>
          </div>
          <Link className="nx-nav-item" href="/settings"><Settings2 size={17} /> {t.settings}</Link>
          <Link className="nx-nav-item" href="/admin"><ShieldCheck size={17} /> {t.admin}</Link>
        </div>
      </aside>

      {mobileOpen && <button className="nx-scrim" onClick={() => setMobileOpen(false)} aria-label="Close navigation" />}

      <section className="nx-main">
        <header className="nx-topbar">
          <div className="nx-topbar-start">
            <button className="nx-icon-btn nx-mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={19} /></button>
            <div className="nx-breadcrumb"><span>{t.workspace}</span><ChevronLeft size={13} /><b>{active === "all" ? t.overview : studios.find((s) => s.id === active)?.title}</b></div>
          </div>
          <div className="nx-topbar-actions"><label className="nx-language-select" aria-label={t.language}><span>{locale.toUpperCase()}</span><select value={locale} onChange={event=>setLocale(event.target.value as Locale)}><option value="en">English</option><option value="ar">العربية</option><option value="fr">Français</option><option value="es">Español</option><option value="de">Deutsch</option></select></label>
            <button className="nx-search-shortcut" onClick={() => { document.getElementById("nx-studio-search")?.focus(); document.getElementById("nx-studios")?.scrollIntoView({ behavior: "smooth" }); }}><Search size={16} /><span>{t.search}</span><kbd>⌘ K</kbd></button>
            <Link href="/activity" className="nx-icon-btn" aria-label={t.activity}><Bell size={17} /></Link>
            <AccountControl />
          </div>
        </header>

        <div className="nx-content">
          <section className="nx-hero">
            <div className="nx-hero-copy">
              <div className="nx-eyebrow"><span /> {t.heroEyebrow}</div>
              <h1>{t.heroTitle} <em>{t.heroAccent}</em><br />{t.heroTitle2}</h1>
              <p>{t.heroDesc}</p>
              <div className="nx-hero-actions">
                <a href="#nx-studios" className="nx-primary-btn">{t.explore} <ArrowLeft size={16} /></a>
                <Link href="/projects" className="nx-quiet-btn">{t.myProjects} <FolderOpen size={16} /></Link>
              </div>
              <div className="nx-trust-line"><span><Check size={13} /> {t.trust1}</span><span><Check size={13} /> {t.trust2}</span><span><Check size={13} /> {t.trust3}</span></div>
            </div>
            <div className="nx-hero-art" aria-hidden="true">
              <div className="nx-art-grid" />
              <div className="nx-art-glow" />
              <div className="nx-orbit nx-orbit-one" /><div className="nx-orbit nx-orbit-two" />
              <div className="nx-glass-tile"><div className="nx-tile-top"><span /><span /><span /><small> NEXORA / STUDIO</small></div><div className="nx-tile-logo nx-tile-wave" aria-hidden="true" /><div className="nx-tile-bottom"><i /><i /><i /><i /></div></div>
              <div className="nx-float-card nx-float-a"><ImageIcon size={16} /><span>{t.visual}</span><b>01</b></div>
              <div className="nx-float-card nx-float-b"><Video size={16} /><span>{t.video}</span><b>02</b></div>
              <div className="nx-art-caption">CREATE · BUILD · IMAGINE</div>
            </div>
            <div className="nx-hero-index">N° 01 <span>CREATIVE WORKSPACE</span></div>
          </section>

          <section className="nx-prompt-panel" id="workspace">
            <div className="nx-prompt-heading"><div><span className="nx-overline">{t.startHere}</span><h2>{t.promptTitle}</h2><p>{t.promptDesc}</p></div><span className="nx-prompt-mark"><WandSparkles size={21} /></span></div>
            <div className="nx-prompt-entry"><textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder={t.promptPlaceholder} rows={2} /><button onClick={() => { if (!prompt.trim()) { setNotice(t.writeFirst); return; } window.location.assign("/studios/assistant?prompt=" + encodeURIComponent(prompt.trim())); }}>{t.startCreate} <WandSparkles size={16} /></button></div>
            <div className="nx-suggestions">{suggestions.map((item) => <button key={item} onClick={() => setPrompt(item)}>{item}</button>)}</div>
          </section>

          {active !== "all" && (() => { const selected = studios.find((item) => item.id === active); return selected ? <StudioWorkspace id={selected.id} title={selected.title} desc={selected.desc} initialPrompt={selected.id === "assistant" ? prompt : ""} /> : null; })()}

          <section className="nx-studios-section" id="nx-studios">
            <div className="nx-section-head"><div><span className="nx-overline">{t.toolsSpace}</span><h2>{t.studios.split("NEXORA")[0]}<i>NEXORA</i></h2><p>{t.studiosDesc}</p></div><label className="nx-studio-search"><Search size={16} /><input id="nx-studio-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.searchStudio} /></label></div>
            <div className="nx-studio-grid">{filtered.map((studio, index) => { const Icon = studio.icon; return <article className="nx-studio-card" key={studio.id}><div className="nx-card-top"><span className={`nx-studio-icon ${studio.color}`}><Icon size={21} /></span><small>{String(index + 1).padStart(2, "0")} / 10</small></div><span className="nx-studio-tag">{studio.tag}</span><h3>{studio.title}</h3><p>{studio.desc}</p><button onClick={() => startStudio(studio.title, studio.id)}>{t.openStudio} <ArrowLeft size={15} /></button></article>; })}</div>
            {filtered.length === 0 && <div className="nx-empty">{t.empty}</div>}
          </section>

          <section className="nx-bottom-strip"><div className="nx-bottom-symbol"><Command size={19} /></div><div><b>{t.bottomTitle}</b><p>{t.bottomDesc}</p></div><Link href="/pricing">{t.plans} <ArrowLeft size={14} /></Link></section>
          <footer className="nx-footer"><span>© 2026 NEXORA AI</span><span>{t.footer}</span><Link href="/settings"><CircleHelp size={13} /> {t.help}</Link></footer>
        </div>
      </section>
      {notice && <div className="nx-toast" role="status">{notice}</div>}
    </main>
  );
}
