import Link from "next/link";
import { ArrowUpLeft, AudioLines, Code2, Image as ImageIcon, Layers3, ShieldCheck, Sparkles, Video, WandSparkles, Orbit, Cpu, Command } from "lucide-react";

const pillars = [
  { icon: Sparkles, number: "01", title: "فخامة هادئة", copy: "مساحات نظيفة، تفاصيل دقيقة، وتجربة تمنحك شعوراً بالثقة." },
  { icon: Orbit, number: "02", title: "عالم سينمائي", copy: "هوية كونية آسرة وكوكب أورانوس ثلاثي الأبعاد بحلقاته المائلة." },
  { icon: Cpu, number: "03", title: "تقنية مستقبلية", copy: "طبقات زجاجية ذكية وتفاصيل ضوئية محسوبة دون ازدحام." },
  { icon: Command, number: "04", title: "ابتكار مستقل", copy: "لغة بصرية أصلية تجمع الإبداع والقوة في تجربة واحدة." }
];

export default function Home() {
  return (
    <main className="nx-landing nx-landing-v2" dir="rtl">
      <header className="nx-landing-header">
        <Link href="/" className="nx-landing-brand" aria-label="NEXORA AI">
          <span className="nx-brand-orb nx-uranus-mark" aria-hidden="true"><span /></span>
          <span className="nx-brand-word">NEXORA<span>AI</span></span>
        </Link>
        <nav className="nx-landing-nav" aria-label="التنقل الرئيسي">
          <a href="#vision">الرؤية</a><a href="#experience">التجربة</a><Link href="/pricing">الأسعار</Link>
        </nav>
        <div className="nx-landing-actions">
          <Link href="/login" className="nx-login-link">تسجيل الدخول</Link>
          <Link href="/workspace" className="nx-header-cta">ابدأ رحلتك <ArrowUpLeft size={15} /></Link>
        </div>
      </header>

      <section className="nx-landing-hero nx-hero-v2" id="vision">
        <div className="nx-hero-grain" />
        <div className="nx-hero-copy nx-copy-v2">
          <div className="nx-landing-eyebrow"><span className="nx-live-pulse" /> INTELLIGENCE, REIMAGINED</div>
          <h1>ما كان خيالاً،<br /><em>أصبح بين يديك.</em></h1>
          <p>NEXORA ليست مجرد مجموعة أدوات. إنها عالم متكامل للذكاء الاصطناعي، صُمّم ليمنح أفكارك مساحة أكبر كي تتحول إلى واقع.</p>
          <div className="nx-hero-cta-row">
            <Link href="/workspace" className="nx-primary-cta">ادخل إلى عالم NEXORA <ArrowUpLeft size={17} /></Link>
            <Link href="/pricing" className="nx-secondary-cta">اكتشف الخطط</Link>
          </div>
          <div className="nx-hero-meta"><span><ShieldCheck size={14} /> تحكم أوضح بمشاريعك</span><span>إبداع • إنتاج • بناء</span></div>
          <div className="nx-hero-signature"><span>01</span><i /> A NEW CREATIVE UNIVERSE</div>
        </div>

        <div className="nx-hero-visual nx-visual-v2" aria-label="كوكب أورانوس ثلاثي الأبعاد وحلقاته">
          <div className="nx-visual-vignette" />
          <div className="nx-visual-grid" />
          <div className="nx-visual-orbit orbit-a" /><div className="nx-visual-orbit orbit-b" />
          <div className="nx-m-wave" aria-hidden="true">M</div>
          <div className="nx-planet-halo" />
          <div className="nx-orbit-ring nx-orbit-back" />
          <div className="nx-planet"><div className="nx-planet-shine" /><div className="nx-planet-bands" /></div>
          <div className="nx-orbit-ring nx-orbit-front" />
          <div className="nx-planet-caption"><span /> NEXORA / ORBITAL SYSTEM</div>
          <div className="nx-float-window nx-window-image"><span className="nx-window-icon"><ImageIcon size={15}/></span><div><b>Visual Studio</b><small>Imagine without limits</small></div></div>
          <div className="nx-float-window nx-window-video"><span className="nx-window-icon"><Video size={15}/></span><div><b>Motion Studio</b><small>Stories in motion</small></div></div>
          <div className="nx-float-window nx-window-audio"><span className="nx-window-icon"><AudioLines size={15}/></span><div><b>Audio Studio</b><small>Sound, shaped by AI</small></div></div>
          <div className="nx-float-window nx-window-code"><span className="nx-window-icon"><Code2 size={15}/></span><div><b>Build Studio</b><small>From thought to product</small></div></div>
          <div className="nx-visual-index">Nº 001 <span>—</span> THE NEXORA UNIVERSE</div>
        </div>
      </section>

      <section className="nx-landing-intro nx-intro-v2" id="experience">
        <span className="nx-section-overline">FOUR DIMENSIONS. ONE IDENTITY.</span>
        <h2>أربع رؤى، <span>في تجربة واحدة.</span></h2>
        <p>فخامة التصميم، رهبة السينما، دقة التقنية، وجرأة الابتكار. أربع ركائز تشكّل هوية NEXORA من أول نظرة إلى آخر تفصيل.</p>
      </section>

      <section className="nx-capabilities nx-pillars-v2">
        <div className="nx-capability-grid nx-pillar-grid">
          {pillars.map((item) => { const Icon = item.icon; return <article className="nx-capability-card nx-pillar-card" key={item.number}><div className="nx-capability-top"><span><Icon size={20}/></span><small>{item.number}</small></div><h3>{item.title}</h3><p>{item.copy}</p><div className="nx-capability-line" /></article>; })}
        </div>
      </section>

      <section className="nx-studio-band nx-band-v2">
        <div className="nx-band-orb"><Layers3 size={25}/></div>
        <div><span className="nx-section-overline">ONE UNIVERSE. MANY POSSIBILITIES.</span><h2>ابدأ بفكرتك.<br />ودع NEXORA توسّع آفاقها.</h2><p>استوديوهات متخصصة لكل مهمة، ضمن منظومة واحدة متناسقة تمنحك الحرية والتحكم.</p></div>
        <Link href="/workspace" className="nx-band-link">اكتشف مساحة العمل <ArrowUpLeft size={17}/></Link>
      </section>

      <footer className="nx-landing-footer"><Link href="/" className="nx-footer-brand"><span className="nx-brand-orb nx-uranus-mark" aria-hidden="true"><span /></span><b>NEXORA AI</b></Link><span>© 2026 NEXORA AI. جميع الحقوق محفوظة.</span><div><Link href="/pricing">الأسعار</Link><Link href="/login">الحساب</Link></div></footer>
    </main>
  );
}
