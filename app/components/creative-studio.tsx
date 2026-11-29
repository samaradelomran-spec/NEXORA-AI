"use client";

import { useState } from "react";
import Link from "next/link";
import { Code2, Gamepad2, Clapperboard, Film, LoaderCircle, Save, Sparkles } from "lucide-react";
import { getSupabaseBrowserClient } from "../../lib/supabase/client";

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

export default function CreativeStudio({ studio }: { studio: Studio }) {
  const item = config[studio];
  const Icon = item.icon;
  const [prompt, setPrompt] = useState("");
  const [settingOne, setSettingOne] = useState(studioSettings[studio].firstOptions[0]);
  const [settingTwo, setSettingTwo] = useState(studioSettings[studio].secondOptions[0]);
  const [provider, setProvider] = useState<"openai" | "anthropic" | "google" | "mistral" | "deepseek" | "groq" | "xai" | "cohere" | "together" | "fireworks">("openai");
  const [result, setResult] = useState("");
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [saved, setSaved] = useState(false);
  const [pendingRequestId, setPendingRequestId] = useState<string | null>(null);

  async function generate() {
    if (!prompt.trim() || busy) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) { setNotice("إعداد Supabase غير موجود بعد."); return; }
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) { setNotice("سجّل الدخول أولاً لاستخدام الاستوديو."); return; }
    const requestId = pendingRequestId || crypto.randomUUID();
    setPendingRequestId(requestId);
    setBusy(true); setNotice(""); setResult(""); setSaved(false);
    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
        body: JSON.stringify({ provider, studio, idempotencyKey: requestId, messages: [{ role: "user", content: `${prompt}\n\nإعدادات المشروع:\n${studioSettings[studio].firstLabel}: ${settingOne}\n${studioSettings[studio].secondLabel}: ${settingTwo}\nقدّم نتيجة منظمة وعملية ومناسبة لهذه الإعدادات.` }] })
      });
      const data = await response.json();
      if (!response.ok) {
        if (data.retryWithNewKey === true || response.status >= 500) setPendingRequestId(null);
        throw new Error(data.error || "تعذر إنشاء المحتوى.");
      }
      setPendingRequestId(null);
      setResult(data.answer);
      setNotice("تم إنشاء المحتوى. راجعه ثم احفظه كمشروع.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "حدث خطأ أثناء الإنشاء.");
    } finally { setBusy(false); }
  }

  async function saveProject() {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !result) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setNotice("سجّل الدخول لحفظ المشروع."); return; }
    setSaving(true); setNotice("");
    const { error } = await supabase.from("projects").insert({
      owner_id: user.id,
      name: item.title + " — " + new Date().toLocaleDateString("ar"),
      description: prompt.slice(0, 500),
      project_type: item.projectType,
      content: { prompt, result, provider }
    });
    if (error) setNotice("تعذر حفظ المشروع: " + error.message);
    else { setSaved(true); setNotice("تم حفظ النتيجة ضمن مشاريع حسابك."); }
    setSaving(false);
  }

  return <section className={`creative-studio-panel creative-studio-${studio}`}>
    <div className="image-studio-head"><div><span className="section-kicker">إنشاء بمساعدة الذكاء الاصطناعي</span><h3>{item.title}</h3><p>اكتب الفكرة، اختر المحرك، ثم أنشئ مسودة مفصلة قابلة للحفظ.</p></div><span><Icon size={22} /></span></div>
    <div className="creative-studio-options">
      <label>{studioSettings[studio].firstLabel}<select value={settingOne} onChange={(e) => { setSettingOne(e.target.value); setPendingRequestId(null); }} disabled={busy}>{studioSettings[studio].firstOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
      <label>{studioSettings[studio].secondLabel}<select value={settingTwo} onChange={(e) => { setSettingTwo(e.target.value); setPendingRequestId(null); }} disabled={busy}>{studioSettings[studio].secondOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
    </div>
    <label className="image-prompt-label">{item.promptLabel}<textarea value={prompt} onChange={(e) => { setPrompt(e.target.value); setPendingRequestId(null); }} rows={5} placeholder={item.placeholder} /></label>
    <div className="creative-controls"><label>محرك الذكاء الاصطناعي<select value={provider} onChange={(e) => { setProvider(e.target.value as typeof provider); setPendingRequestId(null); }} disabled={busy}><option value="openai">OpenAI</option><option value="anthropic">Claude</option><option value="google">Gemini</option><option value="mistral">Mistral</option><option value="deepseek">DeepSeek</option><option value="groq">Groq</option><option value="xai">Grok (xAI)</option><option value="cohere">Cohere</option><option value="together">Together AI</option><option value="fireworks">Fireworks AI</option></select></label><span>يلزم ربط مفتاح المحرك المختار</span></div>
    <button className="image-generate-btn" onClick={() => void generate()} disabled={busy || !prompt.trim()}>{busy ? <LoaderCircle size={17} className="spin" /> : <Sparkles size={17} />}{busy ? "جارٍ إنشاء المحتوى..." : "إنشاء المحتوى"}</button>
    {notice && <p className="image-studio-notice" role="status">{notice}</p>}
    {result && <div className="creative-result"><div className="creative-result-head"><b>النتيجة</b><button onClick={() => void saveProject()} disabled={saving || saved}>{saving ? <LoaderCircle size={15} className="spin" /> : <Save size={15} />}{saved ? "تم الحفظ" : "حفظ كمشروع"}</button></div><pre>{result}</pre>{saved && <Link href="/projects">عرض مشاريعي</Link>}</div>}
    <p className="image-studio-foot">ينشئ هذا الاستوديو محتوى وخططاً ونماذج أولية نصية. إنشاء ملفات قابلة للتشغيل أو نشرها يحتاج خطوات إضافية.</p>
  </section>;
}
