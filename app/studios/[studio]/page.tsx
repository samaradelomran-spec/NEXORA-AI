import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Sparkles } from "lucide-react";
import StudioWorkspace from "../../components/studio-workspace";

const studios: Record<string, { title: string; desc: string }> = {
  assistant: { title: "المساعد الذكي", desc: "مساحة ذكية للأسئلة والتخطيط والتحليل والعمل متعدد المهام." },
  coding: { title: "استوديو البرمجة والتكويد", desc: "اكتب الكود، أصلح الأخطاء، وابنِ الحلول البرمجية." },
  software: { title: "استوديو إنشاء البرامج والأنظمة", desc: "صمّم البرامج والأنظمة وقواعد البيانات وواجهاتها." },
  web: { title: "استوديو المواقع والتطبيقات", desc: "ابنِ مواقع وتطبيقات متكاملة من وصف بسيط." },
  games: { title: "استوديو الألعاب", desc: "صمّم عوالم وشخصيات وتجارب تفاعلية." },
  images: { title: "استوديو الصور", desc: "أنشئ الصور وحرّرها وحسّن تفاصيلها." },
  videos: { title: "استوديو الفيديو", desc: "حوّل النصوص والأفكار إلى فيديو." },
  cinema: { title: "استوديو السينما والأفلام", desc: "خطّط المشاهد واللقطات والأفلام." },
  series: { title: "استوديو المسلسلات", desc: "طوّر الحلقات والشخصيات والسيناريو." },
  audio: { title: "استوديو الصوت", desc: "أنشئ التعليق الصوتي والمؤثرات والموسيقى." }
};

export default async function StudioPage({ params, searchParams }: { params: Promise<{ studio: string }>; searchParams: Promise<{ prompt?: string }> }) {
  const { studio } = await params;
  const query = await searchParams;
  const initialPrompt = studio === "assistant" ? (query.prompt || "").slice(0, 12000) : "";
  const item = studios[studio];
  if (!item) notFound();
  return <main className={`nx-studio-page nx-studio-${studio}`} dir="rtl">
    <header className="nx-studio-page-header">
      <Link href="/workspace" className="nx-studio-back"><ArrowRight size={16}/> مساحة العمل</Link>
      <Link href="/" className="nx-studio-page-brand"><span aria-hidden="true" />NEXORA <i>AI</i></Link>
      <Link href="/settings" className="nx-studio-settings">الإعدادات</Link>
    </header>
    <div className="nx-studio-page-content">
      <div className="nx-studio-page-eyebrow"><Sparkles size={14}/> NEXORA SPECIALIZED WORKSPACE</div>
      <StudioWorkspace id={studio} title={item.title} desc={item.desc} initialPrompt={initialPrompt} />
    </div>
  </main>;
}