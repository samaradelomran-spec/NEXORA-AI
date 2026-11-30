"use client";

import { useEffect, useMemo, useState } from "react";
import { useNexoraLocale } from "../../lib/use-nexora-locale";
import Link from "next/link";
import { ArrowLeft, AudioLines, Bot, CheckCircle2, Clapperboard, Code2, Film, Gamepad2, Image as ImageIcon, Layers3, Search, ShieldCheck, Video } from "lucide-react";

type Category = "all" | "coding" | "software" | "webapps" | "games" | "cinema" | "series" | "video" | "image" | "audio" | "assistant";
const engines = [
  { name: "OpenAI Codex", providerId: "openai", category: "coding", tasks: "كتابة الكود وتصحيح الأخطاء والاختبارات", detail: "محرك برمجة مخصص لمهام التطوير", key: "OPENAI_API_KEY" },
  { name: "Claude Code", providerId: "anthropic", category: "coding", tasks: "تحليل قواعد الكود وبناء الميزات", detail: "مساعد هندسي للمهام البرمجية متعددة الملفات", key: "ANTHROPIC_API_KEY" },
  { name: "DeepSeek Coder", providerId: "deepseek", category: "coding", tasks: "حل المسائل وكتابة الكود", detail: "موصل DeepSeek للمحادثة البرمجية؛ يتطلب مفتاحاً ومعرّف نموذج", key: "DEEPSEEK_API_KEY + DEEPSEEK_MODEL" },
  { name: "Groq Code", providerId: "groq", category: "coding", tasks: "توليد الكود والاستجابة السريعة", detail: "موصل Groq للمحادثة البرمجية؛ يتطلب مفتاحاً ومعرّف نموذج", key: "GROQ_API_KEY + GROQ_MODEL" },

  { name: "OpenAI Software Architect", providerId: "openai", category: "software", tasks: "تصميم معمارية البرامج والأنظمة", detail: "تحليل المتطلبات والواجهات وقواعد البيانات والأمان", key: "OPENAI_API_KEY" },
  { name: "Claude Systems Engineer", providerId: "anthropic", category: "software", tasks: "هندسة الأنظمة وتخطيط التنفيذ", detail: "تفكيك النظام إلى خدمات ومكوّنات وخطوات تنفيذ", key: "ANTHROPIC_API_KEY" },
  { name: "Gemini Software Builder", providerId: "google", category: "software", tasks: "تخطيط البرامج متعددة الوسائط", detail: "تصميم حلول البرامج وربط الملفات والوسائط", key: "GOOGLE_AI_API_KEY" },

  { name: "OpenAI Web & App Designer", providerId: "openai", category: "webapps", tasks: "تصميم المواقع وتطبيقات الويب", detail: "تخطيط الصفحات وتجربة المستخدم والواجهات", key: "OPENAI_API_KEY" },
  { name: "Claude Web & App Builder", providerId: "anthropic", category: "webapps", tasks: "بناء هيكل المواقع والتطبيقات", detail: "تحويل المتطلبات إلى مكوّنات وخدمات وخطة تنفيذ", key: "ANTHROPIC_API_KEY" },
  { name: "Gemini UI/UX Builder", providerId: "google", category: "webapps", tasks: "تجربة المستخدم وتحليل المراجع", detail: "تصميم تدفقات الاستخدام والواجهات بمساعدة الوسائط", key: "GOOGLE_AI_API_KEY" },

  { name: "OpenAI Game Developer", providerId: "openai", category: "games", tasks: "تصميم ميكانيكيات اللعبة والكود", detail: "تطوير الفكرة والأنظمة والمراحل والنماذج الأولية", key: "OPENAI_API_KEY" },
  { name: "Claude Game Designer", providerId: "anthropic", category: "games", tasks: "عالم اللعبة والشخصيات والمراحل", detail: "وثائق تصميم اللعبة وتوازن اللعب والسرد", key: "ANTHROPIC_API_KEY" },
  { name: "DeepSeek Game Programmer", providerId: "deepseek", category: "games", tasks: "برمجة منطق اللعبة وحل المشكلات", detail: "مساعدة برمجية لبناء أنظمة اللعب", key: "DEEPSEEK_API_KEY + DEEPSEEK_MODEL" },

  { name: "OpenAI Film Director", providerId: "openai", category: "cinema", tasks: "المعالجة السينمائية والإخراج واللقطات", detail: "تطوير السيناريو ورؤية المخرج وخطة التصوير", key: "OPENAI_API_KEY" },
  { name: "Claude Screenwriter", providerId: "anthropic", category: "cinema", tasks: "كتابة السيناريو والحوار", detail: "بناء الشخصيات والمشاهد والحوار السينمائي", key: "ANTHROPIC_API_KEY" },
  { name: "Kling AI 4.0", providerId: "kling", category: "cinema", tasks: "توليد فيديو سينمائي حتى 4K", detail: "موصل Kling 4.0 الأصلي؛ يتطلب مفتاح API ورصيداً وصلاحية للنموذج", key: "KLING_API_KEY" },
  { name: "Runway Film Engine", providerId: "runway", category: "cinema", tasks: "توليد الفيديو والمشاهد", detail: "محرك فيديو عبر نقطة النهاية والنموذج المحددين في الحساب", key: "RUNWAY_API_KEY" },
  { name: "Luma Dream Machine", providerId: "luma", category: "cinema", tasks: "إنشاء مشاهد سينمائية", detail: "توليد مقاطع وفق إمكانات النموذج المتاح", key: "LUMA_API_KEY" },
  { name: "Gemini Omni Cinema", providerId: "google", category: "cinema", tasks: "توليد فيديو قصير من الوصف", detail: "فيديو عبر Gemini Omni حسب أهلية النموذج والحساب", key: "GOOGLE_AI_API_KEY" },

  { name: "OpenAI Series Writer", providerId: "openai", category: "series", tasks: "تطوير المسلسل والحلقات", detail: "خريطة الموسم وأقواس الشخصيات ومخططات الحلقات", key: "OPENAI_API_KEY" },
  { name: "Claude Series Room", providerId: "anthropic", category: "series", tasks: "كتابة الحلقات والسيناريو", detail: "تطوير عالم المسلسل واستمرارية الشخصيات والحوار", key: "ANTHROPIC_API_KEY" },

  { name: "fal.ai Video Engine", providerId: "fal", category: "video", tasks: "توليد الفيديو عبر نماذج متعددة", detail: "يستخدم نقطة نهاية الفيديو المحددة في FAL_VIDEO_MODEL", key: "FAL_KEY + FAL_VIDEO_MODEL" },
  { name: "OpenAI Image Engine", providerId: "openai", category: "image", tasks: "إنشاء الصور وتحريرها", detail: "توليد الصور من النص وتعديلها وفق دعم النموذج", key: "OPENAI_API_KEY" },
  { name: "ElevenLabs Voice Engine", providerId: "elevenlabs", category: "audio", tasks: "التعليق الصوتي وتحويل النص إلى كلام", detail: "توليد الصوت وفق الصوت والنموذج المحددين", key: "ELEVENLABS_API_KEY" },
  { name: "NEXORA AI Assistant", providerId: "openai", category: "assistant", tasks: "المساعدة العامة والبحث والتخطيط", detail: "مساعد المنصة متعدد الاستخدامات", key: "OPENAI_API_KEY" }
] as const;

const categories: { id: Category; label: string; icon: typeof Bot }[] = [
  { id: "all", label: "all", icon: Bot },
  { id: "coding", label: "coding", icon: Code2 },
  { id: "software", label: "software", icon: Layers3 },
  { id: "webapps", label: "webapps", icon: Code2 },
  { id: "games", label: "games", icon: Gamepad2 },
  { id: "cinema", label: "cinema", icon: Clapperboard },
  { id: "series", label: "series", icon: Film },
  { id: "video", label: "video", icon: Video },
  { id: "image", label: "image", icon: ImageIcon },
  { id: "audio", label: "audio", icon: AudioLines },
  { id: "assistant", label: "assistant", icon: Bot }
];

const directoryWords = {
 en:{back:"Back to workspace",kicker:"AI ECOSYSTEM",title:"Model directory",intro:"25 engines across 10 independent specialties. Each engine has a dedicated API connector.",noticeTitle:"Transparent connection status",notice:"A ready connector means the code integration exists. An engine is not shown as operational until its key is added and a real test succeeds.",engines:"Engines in the roadmap",specialties:"Independent specialties",resolution:"Depends on model support",search:"Search engines...",configuredTest:"Key present · real test required",keyOnly:"Key present · connector inactive",connectorOnly:"Connector ready · add key",unlinked:"Not connected",env:"Environment variable:",empty:"No matching engines found.",foot:"Each specialty has dedicated engines. Actual availability depends on provider keys, account access, and successful tests.",all:"All engines",coding:"Coding",software:"Software & systems",webapps:"Websites & apps",games:"Games",cinema:"Cinema & film",series:"Series",video:"Video",image:"Images",audio:"Audio",assistant:"AI assistant"},
 ar:{back:"العودة لمساحة العمل",kicker:"منظومة الذكاء الاصطناعي",title:"مكتبة المحركات",intro:"25 محركاً موزعاً على 10 تخصصات مستقلة؛ لكل محرك موصل API محدد.",noticeTitle:"حالة الربط بشفافية",notice:"الموصل الجاهز يعني أن التكامل البرمجي موجود. لا نعرض المحرك على أنه يعمل قبل إضافة المفتاح وإجراء اختبار فعلي ناجح.",engines:"محركاً ضمن الخطة",specialties:"تخصصات مستقلة",resolution:"حسب دعم كل نموذج",search:"ابحث عن محرك...",configuredTest:"المفتاح موجود · يحتاج اختبار فعلي",keyOnly:"المفتاح موجود · الموصل غير مفعّل",connectorOnly:"الموصل جاهز · أضف المفتاح",unlinked:"غير مربوط",env:"متغير الربط:",empty:"ما لقينا محركاً مطابقاً لبحثك.",foot:"كل تخصص له محركاته المستقلة؛ توفر الخدمة الفعلي يعتمد على مفاتيح المزودين وإتاحتها واختبارها.",all:"كل المحركات",coding:"البرمجة والتكويد",software:"البرامج والأنظمة",webapps:"المواقع والتطبيقات",games:"الألعاب",cinema:"السينما والأفلام",series:"المسلسلات",video:"الفيديو",image:"الصور",audio:"الصوت",assistant:"المساعد الذكي"},
 fr:{back:"Retour à l’espace de travail",kicker:"ÉCOSYSTÈME IA",title:"Répertoire des modèles",intro:"25 moteurs répartis dans 10 spécialités indépendantes, chacun avec son connecteur API.",noticeTitle:"État de connexion transparent",notice:"Un connecteur prêt signifie que l’intégration logicielle existe. Un moteur n’est pas présenté comme opérationnel avant l’ajout de sa clé et la réussite d’un test réel.",engines:"Moteurs prévus",specialties:"Spécialités indépendantes",resolution:"Selon le modèle",search:"Rechercher un moteur...",configuredTest:"Clé présente · test réel requis",keyOnly:"Clé présente · connecteur inactif",connectorOnly:"Connecteur prêt · ajouter une clé",unlinked:"Non connecté",env:"Variable d’environnement :",empty:"Aucun moteur correspondant.",foot:"Chaque spécialité dispose de moteurs dédiés. La disponibilité dépend des clés, des droits du compte fournisseur et des tests réussis.",all:"Tous les moteurs",coding:"Programmation",software:"Logiciels et systèmes",webapps:"Sites et applications",games:"Jeux",cinema:"Cinéma et films",series:"Séries",video:"Vidéo",image:"Images",audio:"Audio",assistant:"Assistant IA"},
 es:{back:"Volver al espacio de trabajo",kicker:"ECOSISTEMA DE IA",title:"Directorio de modelos",intro:"25 motores en 10 especialidades independientes, cada uno con su conector API.",noticeTitle:"Estado de conexión transparente",notice:"Un conector listo significa que existe la integración de código. No se muestra un motor como operativo hasta añadir su clave y superar una prueba real.",engines:"Motores previstos",specialties:"Especialidades independientes",resolution:"Según el modelo",search:"Buscar motores...",configuredTest:"Clave presente · requiere prueba real",keyOnly:"Clave presente · conector inactivo",connectorOnly:"Conector listo · añade la clave",unlinked:"Sin conexión",env:"Variable de entorno:",empty:"No se encontraron motores.",foot:"Cada especialidad tiene motores dedicados. La disponibilidad depende de las claves, los permisos de la cuenta y las pruebas satisfactorias.",all:"Todos los motores",coding:"Programación",software:"Software y sistemas",webapps:"Webs y aplicaciones",games:"Juegos",cinema:"Cine y películas",series:"Series",video:"Vídeo",image:"Imágenes",audio:"Audio",assistant:"Asistente de IA"},
 de:{back:"Zurück zum Arbeitsbereich",kicker:"KI-ÖKOSYSTEM",title:"Modellverzeichnis",intro:"25 Engines in 10 unabhängigen Fachbereichen, jeweils mit eigenem API-Connector.",noticeTitle:"Transparenter Verbindungsstatus",notice:"Ein bereiter Connector bedeutet, dass die Code-Integration vorhanden ist. Eine Engine gilt erst nach Schlüsselkonfiguration und erfolgreichem Live-Test als betriebsbereit.",engines:"Engines im Plan",specialties:"Unabhängige Fachbereiche",resolution:"Abhängig vom Modell",search:"Engines suchen...",configuredTest:"Schlüssel vorhanden · Live-Test erforderlich",keyOnly:"Schlüssel vorhanden · Connector inaktiv",connectorOnly:"Connector bereit · Schlüssel hinzufügen",unlinked:"Nicht verbunden",env:"Umgebungsvariable:",empty:"Keine passenden Engines gefunden.",foot:"Jeder Fachbereich hat eigene Engines. Die Verfügbarkeit hängt von Anbieterschlüsseln, Kontoberechtigungen und erfolgreichen Tests ab.",all:"Alle Engines",coding:"Programmierung",software:"Software und Systeme",webapps:"Websites und Apps",games:"Spiele",cinema:"Kino und Film",series:"Serien",video:"Video",image:"Bilder",audio:"Audio",assistant:"KI-Assistent"}
} as const;

function iconFor(category: string) {
  if (["coding", "software", "webapps"].includes(category)) return <Code2 size={20} />;
  if (category === "games") return <Gamepad2 size={20} />;
  if (category === "cinema") return <Clapperboard size={20} />;
  if (category === "series") return <Film size={20} />;
  if (category === "video") return <Video size={20} />;
  if (category === "image") return <ImageIcon size={20} />;
  if (category === "audio") return <AudioLines size={20} />;
  return <Bot size={20} />;
}

export default function ModelDirectory() {
  const { locale, isRtl } = useNexoraLocale();
  const t = directoryWords[locale];
  const [category, setCategory] = useState<Category>("all");
  const [query, setQuery] = useState("");
  const [configured, setConfigured] = useState<Record<string, boolean>>({});
  const [integrated, setIntegrated] = useState<Record<string, boolean>>({});

  useEffect(() => {
    void fetch("/api/system/status", { cache: "no-store" }).then((response) => response.json()).then((data) => {
      const next: Record<string, boolean> = {};
      const connected: Record<string, boolean> = {};
      for (const provider of data.providers || []) { next[provider.id] = Boolean(provider.configured); connected[provider.id] = Boolean(provider.integrated); }
      setConfigured(next);
      setIntegrated(connected);
    }).catch(() => setConfigured({}));
  }, []);

  const visible = useMemo(() => engines.filter((engine) =>
    (category === "all" || engine.category === category) &&
    (engine.name.toLowerCase().includes(query.toLowerCase()) || engine.tasks.includes(query) || engine.detail.includes(query))
  ), [category, query]);

  return <main className="portal-shell" dir={isRtl ? "rtl" : "ltr"} lang={locale}>
    <header className="portal-top"><Link href="/workspace" className="portal-back"><ArrowLeft size={16} /> {t.back}</Link><span className="portal-brand">NEXORA <b>AI</b></span></header>
    <section className="portal-content">
      <div className="portal-heading"><div><span className="section-kicker">{t.kicker}</span><h1>{t.title}</h1><p>{t.intro}</p></div><span className="portal-heading-icon"><Bot size={25} /></span></div>
      <div className="engine-notice"><ShieldCheck size={19} /><div><b>{t.noticeTitle}</b><p>{t.notice}</p></div></div>
      <div className="engine-stats"><div><strong>{engines.length}</strong><span>{t.engines}</span></div><div><strong>10</strong><span>{t.specialties}</span></div><div><strong>2K / 4K</strong><span>{t.resolution}</span></div></div>
      <div className="engine-tools"><div className="engine-tabs">{categories.map((item) => { const Icon = item.icon; return <button key={item.id} onClick={() => setCategory(item.id)} className={category === item.id ? "engine-tab active" : "engine-tab"}><Icon size={15} />{t[item.id]}</button>; })}</div><label className="engine-search"><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.search} /></label></div>
      <div className="engine-grid">{visible.map((engine) => <article className="engine-card" key={engine.name}><div className="engine-card-top"><span className="engine-avatar">{iconFor(engine.category)}</span><span className={configured[engine.providerId] ? "engine-status engine-configured" : integrated[engine.providerId] ? "engine-status engine-integrated" : "engine-status"}><i />{configured[engine.providerId] && integrated[engine.providerId] ? "المفتاح موجود · يحتاج اختبار فعلي" : configured[engine.providerId] ? "المفتاح موجود · الموصل غير مفعّل" : integrated[engine.providerId] ? "الموصل جاهز · أضف المفتاح" : "غير مربوط"}</span></div><h2>{engine.name}</h2><b className="engine-task">{engine.tasks}</b><p>{engine.detail}</p><div className="engine-key">{t.env} <code>{engine.key}</code></div></article>)}</div>
      {visible.length === 0 && <p className="engine-empty">ما لقينا محركاً مطابقاً لبحثك.</p>}
      <div className="engine-foot"><CheckCircle2 size={17} /><span>كل تخصص له محركاته المستقلة؛ توفر الخدمة الفعلي يعتمد على مفاتيح المزودين وإتاحتها واختبارها.</span></div>
    </section>
  </main>;
}
