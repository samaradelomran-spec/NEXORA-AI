"use client";

import Link from "next/link";
import { ArrowUpRight, Code2, Palette, Clapperboard, AudioLines, Video, Gamepad2, ChevronDown } from "lucide-react";
import { useNexoraLocale } from "../lib/use-nexora-locale";

const copy = {
  en: { navStudios:"Studios", navPricing:"Pricing", eyebrow:"A quieter kind of intelligence", title:"Make room for", accent:"what’s next.", desc:"A considered AI workspace for building, designing and creating — with a dedicated studio for every discipline.", explore:"Explore the studios", signIn:"Sign in", section:"YOUR CREATIVE WORKSPACE", heading:"One platform. Dedicated spaces.", sub:"Move directly into the space built for the work you want to do.", cards:[["Build & code","Develop software, websites, apps and interactive experiences.","Open workspace"],["Visual design","Create, edit and refine images and visual concepts.","Open design studio"],["Film & series","Develop stories, scripts, scenes and cinematic concepts.","Open film studio"],["Video production","Turn ideas and scripts into video projects.","Open video studio"],["Audio & music","Create voice, sound and music projects.","Open audio studio"],["Game creation","Shape game worlds, characters and interactive ideas.","Open game studio"]],footer:"A focused space for ambitious ideas." },
  ar: { navStudios:"الاستوديوهات", navPricing:"الأسعار", eyebrow:"ذكاء اصطناعي برؤية أكثر هدوءاً", title:"اترك مساحة", accent:"لما هو قادم.", desc:"مساحة عمل متكاملة بالذكاء الاصطناعي للبناء والتصميم والإبداع، مع واجهة مستقلة لكل تخصص.", explore:"استكشف الاستوديوهات", signIn:"تسجيل الدخول", section:"مساحة العمل الإبداعية", heading:"منصة واحدة. مساحات مستقلة.", sub:"انتقل مباشرة إلى الواجهة المصممة للمهمة التي تريد إنجازها.", cards:[["البرمجة والتطوير","طوّر البرامج والمواقع والتطبيقات والتجارب التفاعلية.","افتح مساحة البرمجة"],["التصميم البصري","أنشئ الصور وعدّلها وطوّر الأفكار البصرية.","افتح استوديو التصميم"],["الأفلام والمسلسلات","طوّر القصص والسيناريوهات والمشاهد والأفكار السينمائية.","افتح استوديو السينما"],["إنتاج الفيديو","حوّل الأفكار والسيناريوهات إلى مشاريع فيديو.","افتح استوديو الفيديو"],["الصوت والموسيقى","أنشئ التعليق الصوتي والمؤثرات والمشاريع الموسيقية.","افتح استوديو الصوت"],["إنشاء الألعاب","صمّم عوالم الألعاب والشخصيات والتجارب التفاعلية.","افتح استوديو الألعاب"]],footer:"مساحة مركّزة للأفكار الكبيرة." },
  fr: { navStudios:"Studios", navPricing:"Tarifs", eyebrow:"Une intelligence plus sereine", title:"Faites place", accent:"à la suite.", desc:"Un espace IA pensé pour construire, concevoir et créer, avec un studio dédié à chaque discipline.", explore:"Explorer les studios", signIn:"Connexion", section:"VOTRE ESPACE CRÉATIF", heading:"Une plateforme. Des espaces dédiés.", sub:"Accédez directement à l’espace adapté à votre prochain projet.", cards:[["Développement & code","Créez logiciels, sites, applications et expériences interactives.","Ouvrir le studio"],["Design visuel","Créez, retouchez et affinez vos images et concepts visuels.","Ouvrir le studio"],["Cinéma & séries","Développez histoires, scénarios, scènes et concepts cinématographiques.","Ouvrir le studio"],["Production vidéo","Transformez idées et scripts en projets vidéo.","Ouvrir le studio"],["Audio & musique","Créez voix, sons et projets musicaux.","Ouvrir le studio"],["Création de jeux","Imaginez mondes, personnages et expériences interactives.","Ouvrir le studio"]],footer:"Un espace concentré pour les grandes idées." },
  es: { navStudios:"Estudios", navPricing:"Precios", eyebrow:"Una inteligencia más serena", title:"Haz espacio", accent:"para lo que viene.", desc:"Un espacio de IA para construir, diseñar y crear, con un estudio dedicado a cada disciplina.", explore:"Explorar estudios", signIn:"Iniciar sesión", section:"TU ESPACIO CREATIVO", heading:"Una plataforma. Espacios dedicados.", sub:"Entra directamente al espacio creado para tu próximo proyecto.", cards:[["Desarrollo y código","Crea software, sitios web, aplicaciones y experiencias interactivas.","Abrir estudio"],["Diseño visual","Crea, edita y perfecciona imágenes y conceptos visuales.","Abrir estudio"],["Cine y series","Desarrolla historias, guiones, escenas y conceptos cinematográficos.","Abrir estudio"],["Producción de vídeo","Convierte ideas y guiones en proyectos de vídeo.","Abrir estudio"],["Audio y música","Crea voces, sonidos y proyectos musicales.","Abrir estudio"],["Creación de juegos","Diseña mundos, personajes y experiencias interactivas.","Abrir estudio"]],footer:"Un espacio enfocado para ideas ambiciosas." },
  de: { navStudios:"Studios", navPricing:"Preise", eyebrow:"Eine ruhigere Art von Intelligenz", title:"Raum für", accent:"das, was kommt.", desc:"Ein durchdachter KI-Arbeitsbereich zum Entwickeln, Gestalten und Kreieren – mit einem eigenen Studio für jeden Bereich.", explore:"Studios entdecken", signIn:"Anmelden", section:"DEIN KREATIVER ARBEITSBEREICH", heading:"Eine Plattform. Eigene Arbeitsbereiche.", sub:"Wechsle direkt in den Bereich für dein nächstes Vorhaben.", cards:[["Entwicklung & Code","Entwickle Software, Websites, Apps und interaktive Erlebnisse.","Studio öffnen"],["Visuelles Design","Erstelle, bearbeite und verfeinere Bilder und visuelle Konzepte.","Studio öffnen"],["Film & Serien","Entwickle Geschichten, Drehbücher, Szenen und Filmkonzepte.","Studio öffnen"],["Videoproduktion","Verwandle Ideen und Skripte in Videoprojekte.","Studio öffnen"],["Audio & Musik","Erstelle Stimmen, Sounds und Musikprojekte.","Studio öffnen"],["Spieleentwicklung","Gestalte Spielwelten, Figuren und interaktive Erlebnisse.","Studio öffnen"]],footer:"Ein fokussierter Raum für große Ideen." }
} as const;

const studios = [
  { icon: Code2, href:"/studios/coding" },
  { icon: Palette, href:"/studios/images" },
  { icon: Clapperboard, href:"/studios/cinema" },
  { icon: Video, href:"/studios/videos" },
  { icon: AudioLines, href:"/studios/audio" },
  { icon: Gamepad2, href:"/studios/games" }
];

export default function Home() {
  const { locale, setLocale, isRtl } = useNexoraLocale();
  const t = copy[locale];
  return <main className="nx-home" dir={isRtl ? "rtl" : "ltr"} lang={locale}>
    <header className="nx-home-header">
      <Link href="/" className="nx-home-brand" aria-label="NEXORA AI">NEXORA AI</Link>
      <nav className="nx-home-nav"><a href="#studios">{t.navStudios}</a><Link href="/pricing">{t.navPricing}</Link></nav>
      <label className="nx-home-language" aria-label="Language"><span>{locale.toUpperCase()}</span><ChevronDown size={13}/><select value={locale} onChange={e=>setLocale(e.target.value as "en"|"ar"|"fr"|"es"|"de")}><option value="en">English</option><option value="ar">العربية</option><option value="fr">Français</option><option value="es">Español</option><option value="de">Deutsch</option></select></label>
    </header>
    <section className="nx-home-hero">
      <div className="nx-home-nebula" aria-hidden="true"><i/><i/><i/></div>
      <div className="nx-home-hero-copy">
        <span className="nx-home-eyebrow">{t.eyebrow}</span>
        <h1>{t.title}<br/><em>{t.accent}</em></h1>
        <p>{t.desc}</p>
        <div className="nx-home-hero-actions"><a href="#studios" className="nx-home-primary">{t.explore} <ArrowUpRight size={16}/></a><Link href="/login" className="nx-home-secondary">{t.signIn}</Link></div>
      </div>
      <div className="nx-home-horizon" aria-hidden="true"/>
    </section>
    <section className="nx-home-studios" id="studios">
      <div className="nx-home-section-head"><span>{t.section}</span><h2>{t.heading}</h2><p>{t.sub}</p></div>
      <div className="nx-home-grid">{studios.map((studio,i)=>{const Icon=studio.icon;return <Link href={studio.href} className="nx-home-card" key={studio.href}><span className="nx-home-card-icon"><Icon size={21}/></span><h3>{t.cards[i][0]}</h3><p>{t.cards[i][1]}</p><span className="nx-home-card-link">{t.cards[i][2]} <ArrowUpRight size={15}/></span></Link>})}</div>
    </section>
    <footer className="nx-home-footer"><Link href="/" className="nx-home-brand">NEXORA AI</Link><span>© 2026 NEXORA AI. {t.footer}</span><Link href="/pricing">{t.navPricing}</Link></footer>
  </main>;
}
