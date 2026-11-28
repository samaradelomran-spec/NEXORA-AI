import Link from "next/link";
import { ArrowUpRight, AudioLines, Code2, Image as ImageIcon, Layers3, ShieldCheck, Sparkles, Video, WandSparkles } from "lucide-react";

const capabilities = [
  { icon: WandSparkles, number: "01", title: "ذكاء اصطناعي موحّد", copy: "انتقل بين أدوات الإبداع والعمل من مساحة واحدة، مع تجربة واضحة لكل مهمة." },
  { icon: ImageIcon, number: "02", title: "إنتاج بصري متقدم", copy: "أنشئ الصور والمشاهد والفيديو والصوت ضمن مساحات متخصصة." },
  { icon: Code2, number: "03", title: "بناء وتطوير", copy: "حوّل الأفكار إلى مواقع وتطبيقات وبرمجيات ومشاريع قابلة للتطوير." }
];

export default function Home() {
  return (
    <main className="nx-landing" dir="rtl">
      <header className="nx-landing-header">
        <Link href="/" className="nx-landing-brand" aria-label="NEXORA AI">
          <span className="nx-brand-orb nx-uranus-mark" aria-hidden="true"><span /></span>
          <span className="nx-brand-word">NEXORA<span>AI</span></span>
        </Link>
        <nav className="nx-landing-nav" aria-label="التنقل الرئيسي">
          <a href="#platform">المنصة</a>
          <a href="#capabilities">الإمكانات</a>
          <Link href="/pricing">الأسعار</Link>
        </nav>
        <div className="nx-landing-actions">
          <Link href="/login" className="nx-login-link">تسجيل الدخول</Link>
          <Link href="/workspace" className="nx-header-cta">ابدأ الآن <ArrowUpRight size={15} /></Link>
        </div>
      </header>

      <section className="nx-landing-hero" id="platform">
        <div className="nx-hero-grain" />
        <div className="nx-hero-copy">
          <div className="nx-landing-eyebrow"><span className="nx-live-pulse" /> منصة ذكاء اصطناعي لصناعة ما تتخيله</div>
          <h1>أفكارك تستحق<br /><em>آفاقاً بلا حدود.</em></h1>
          <p>منصة واحدة تجمع أدوات الذكاء الاصطناعي للإبداع والبناء والإنتاج. مساحة مصممة لتمنحك تركيزاً أكبر، وتحكماً أوضح، ونتائج ترتقي بطموحك.</p>
          <div className="nx-hero-cta-row">
            <Link href="/workspace" className="nx-primary-cta">اكتشف مساحة العمل <ArrowUpRight size={17} /></Link>
            <Link href="/login" className="nx-secondary-cta">أنشئ حسابك</Link>
          </div>
          <div className="nx-hero-meta"><span><ShieldCheck size={14} /> حسابك ومشاريعك في مساحة واحدة</span><span>مصممة للمبدعين والفرق</span></div>
        </div>
        <div className="nx-hero-visual" aria-label="شعار NEXORA ثلاثي الأبعاد">
          <div className="nx-visual-vignette" />
          <div className="nx-star nx-star-one" /><div className="nx-star nx-star-two" /><div className="nx-star nx-star-three" />
          <div className="nx-planet-halo" />
          <div className="nx-m-wave" aria-hidden="true">M</div>
          <div className="nx-orbit-ring nx-orbit-back" />
          <div className="nx-planet">
            <div className="nx-planet-shine" />
            <div className="nx-planet-bands" />
          </div>
          <div className="nx-orbit-ring nx-orbit-front" />
          <div className="nx-float-window nx-window-image"><span className="nx-window-icon"><ImageIcon size={15}/></span><div><b>Image Studio</b><small>Visual creation</small></div><span className="nx-window-dot" /></div>
          <div className="nx-float-window nx-window-video"><span className="nx-window-icon"><Video size={15}/></span><div><b>Motion Studio</b><small>Video generation</small></div><span className="nx-window-dot" /></div>
          <div className="nx-visual-label">NEXORA INTELLIGENCE <span>·</span> 001</div>
        </div>
        <div className="nx-hero-bottomline"><span>CREATE WITH INTENTION</span><span>01 — 03</span></div>
      </section>

      <section className="nx-landing-intro">
        <span className="nx-section-overline">THE NEXORA EXPERIENCE</span>
        <h2>كل شيء يبدأ بفكرة.<br /><span>والباقي مساحة للإبداع.</span></h2>
        <p>لا تحتاج إلى التنقل بين عشرات الأدوات لتنجز عملاً واحداً. NEXORA تمنح كل مهمة بيئتها الخاصة، مع تجربة متناسقة من البداية إلى النهاية.</p>
      </section>

      <section className="nx-capabilities" id="capabilities">
        <div className="nx-capabilities-head"><div><span className="nx-section-overline">مصممة حول طريقة عملك</span><h2>قوة متكاملة. <i>تجربة أبسط.</i></h2></div><Link href="/workspace">استكشف المنصة <ArrowUpRight size={15}/></Link></div>
        <div className="nx-capability-grid">
          {capabilities.map((item) => { const Icon = item.icon; return <article className="nx-capability-card" key={item.number}><div className="nx-capability-top"><span><Icon size={20}/></span><small>{item.number}</small></div><h3>{item.title}</h3><p>{item.copy}</p><div className="nx-capability-line" /></article>; })}
        </div>
      </section>

      <section className="nx-studio-band">
        <div className="nx-band-orb"><Layers3 size={25}/></div>
        <div><span className="nx-section-overline">YOUR CREATIVE SYSTEM</span><h2>مساحات مستقلة.<br />منظومة واحدة.</h2><p>استوديو الصور ليس استوديو الفيديو، ولوحة الإدارة ليست مساحة العمل. لكل تجربة واجهتها وأدواتها ومسارها الخاص.</p></div>
        <Link href="/workspace" className="nx-band-link">ادخل إلى NEXORA <ArrowUpRight size={17}/></Link>
      </section>

      <footer className="nx-landing-footer"><Link href="/" className="nx-footer-brand"><span className="nx-brand-orb nx-uranus-mark" aria-hidden="true"><span /></span><b>NEXORA AI</b></Link><span>© 2026 NEXORA AI. جميع الحقوق محفوظة.</span><div><Link href="/pricing">الأسعار</Link><Link href="/login">الحساب</Link></div></footer>
    </main>
  );
}