export const dynamic = "force-dynamic";

type ProviderStatus = { id: string; name: string; configured: boolean; integrated: boolean };
const has = (...names: string[]) => names.every((name) => Boolean(process.env[name]?.trim()));
const hasAny = (...names: string[]) => names.some((name) => Boolean(process.env[name]?.trim()));

export async function GET() {
  const googleKey = hasAny("GOOGLE_AI_API_KEY", "GEMINI_API_KEY");
  const supabaseConfigured = has("NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY");
  const serviceConfigured = has("SUPABASE_SERVICE_ROLE_KEY");
  const configuredOwners = (process.env.NEXORA_ADMIN_EMAILS || "").split(",").map((value) => value.trim()).filter(Boolean);
  const checks = [
    { id: "supabase", label: "Supabase للحسابات والبيانات", configured: supabaseConfigured && serviceConfigured, required: ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"], note: "وجود المفاتيح لا يثبت وجود الجداول أو نجاح سياسات RLS." },
    { id: "email-auth", label: "تسجيل البريد الإلكتروني", configured: false, required: ["إعداد Email Provider وSMTP داخل Supabase"], note: "لا يمكن تأكيد إعداد Email Provider وSMTP من متغيرات الموقع؛ يلزم فحص Supabase وتجربة تسجيل دخول فعلية." },
    { id: "google-oauth", label: "دخول Google", configured: false, required: ["إعداد Google OAuth داخل Supabase ومزود Google"], note: "حالة OAuth غير قابلة للقراءة من متغيرات الموقع؛ يلزم التحقق يدوياً داخل Supabase وتجربة تسجيل دخول فعلية." },
    { id: "microsoft-oauth", label: "دخول Microsoft", configured: false, required: ["تفعيل Azure Provider وإعداد بيانات تطبيق Microsoft داخل Supabase"], note: "حالة Azure OAuth غير قابلة للقراءة من متغيرات الموقع؛ يلزم التحقق يدوياً وتجربة تسجيل دخول فعلية." },
    { id: "apple-oauth", label: "دخول Apple", configured: false, required: ["إعداد Apple Service ID والمفتاح وبيانات الفريق داخل Supabase"], note: "حالة Apple OAuth غير قابلة للقراءة من متغيرات الموقع؛ يلزم التحقق يدوياً وتجربة تسجيل دخول فعلية." },
    { id: "admin", label: "صلاحيات NEXORA MASTER CONTROL", configured: configuredOwners.length === 1 && serviceConfigured, required: ["بريد مالك واحد فقط في NEXORA_ADMIN_EMAILS", "SUPABASE_SERVICE_ROLE_KEY"], note: "تُرفض قائمة المالكين إذا احتوت أكثر من بريد؛ فحص الإعدادات لا يغني عن اختبار الجلسة." },
    { id: "credits", label: "محفظة النقاط", configured: supabaseConfigured && serviceConfigured, required: ["Supabase", "SUPABASE_SERVICE_ROLE_KEY", "تطبيق migrations"], note: "يجب تطبيق migrations واختبار عمليات الشحن والخصم والاسترداد." },
    { id: "tron", label: "دفع USDT عبر TRON TRC20", configured: has("NEXORA_TRON_RECEIVE_ADDRESS", "TRONGRID_API_KEY", "PAYMENT_CRON_SECRET") && serviceConfigured, required: ["NEXORA_TRON_RECEIVE_ADDRESS", "TRONGRID_API_KEY", "PAYMENT_CRON_SECRET", "SUPABASE_SERVICE_ROLE_KEY"], note: "لا تعتبر المدفوعات جاهزة قبل تطبيق migration واختبار تحويل حقيقي مضبوط." },
    { id: "stripe", label: "اشتراكات Stripe", configured: has("STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "STRIPE_PRO_PRICE_ID"), required: ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "STRIPE_PRO_PRICE_ID"], note: "يلزم اختبار Checkout وWebhook في وضع الاختبار قبل التفعيل." },
    { id: "openai", label: "OpenAI", configured: has("OPENAI_API_KEY", "OPENAI_MODEL"), required: ["OPENAI_API_KEY", "OPENAI_MODEL"], note: "فحص وجود الإعدادات لا يثبت صلاحية المفتاح أو النموذج." },
    { id: "anthropic", label: "Anthropic Claude", configured: has("ANTHROPIC_API_KEY", "ANTHROPIC_MODEL"), required: ["ANTHROPIC_API_KEY", "ANTHROPIC_MODEL"], note: "فحص إعدادات فقط." },
    { id: "google", label: "Google Gemini", configured: googleKey && has("GEMINI_MODEL"), required: ["GOOGLE_AI_API_KEY أو GEMINI_API_KEY", "GEMINI_MODEL"], note: "فحص إعدادات فقط." },
    { id: "mistral", label: "Mistral", configured: has("MISTRAL_API_KEY", "MISTRAL_MODEL"), required: ["MISTRAL_API_KEY", "MISTRAL_MODEL"], note: "فحص إعدادات فقط." },
    { id: "deepseek", label: "DeepSeek", configured: has("DEEPSEEK_API_KEY", "DEEPSEEK_MODEL"), required: ["DEEPSEEK_API_KEY", "DEEPSEEK_MODEL"], note: "فحص إعدادات فقط." },
    { id: "groq", label: "Groq", configured: has("GROQ_API_KEY", "GROQ_MODEL"), required: ["GROQ_API_KEY", "GROQ_MODEL"], note: "فحص إعدادات فقط." },
    { id: "xai", label: "xAI Grok", configured: has("XAI_API_KEY", "XAI_MODEL"), required: ["XAI_API_KEY", "XAI_MODEL"], note: "فحص إعدادات فقط." },
    { id: "cohere", label: "Cohere", configured: has("COHERE_API_KEY", "COHERE_MODEL"), required: ["COHERE_API_KEY", "COHERE_MODEL"], note: "فحص إعدادات فقط." },
    { id: "together", label: "Together AI", configured: has("TOGETHER_API_KEY", "TOGETHER_MODEL"), required: ["TOGETHER_API_KEY", "TOGETHER_MODEL"], note: "فحص إعدادات فقط." },
    { id: "fireworks", label: "Fireworks AI", configured: has("FIREWORKS_API_KEY", "FIREWORKS_MODEL"), required: ["FIREWORKS_API_KEY", "FIREWORKS_MODEL"], note: "فحص إعدادات فقط." },
    { id: "image", label: "توليد الصور", configured: has("OPENAI_API_KEY", "OPENAI_IMAGE_MODEL") || (googleKey && has("GEMINI_IMAGE_MODEL")) || has("FAL_KEY", "FAL_IMAGE_MODEL") || has("REPLICATE_API_TOKEN", "REPLICATE_IMAGE_MODEL") || has("STABILITY_API_KEY"), required: ["مزود صور واحد على الأقل مع نموذج متاح"], note: "الدقة والميزات تعتمد على المزود والنموذج." },
    { id: "video", label: "توليد الفيديو", configured: has("FAL_KEY", "FAL_VIDEO_MODEL") || has("RUNWAY_API_KEY", "RUNWAY_VIDEO_MODEL") || has("LUMA_API_KEY", "LUMA_VIDEO_MODEL") || has("KLING_API_KEY") || (googleKey && has("GEMINI_VIDEO_MODEL")), required: ["مزود فيديو واحد على الأقل مع نموذج متاح"], note: "الفيديو الطويل يُنتج على شكل مهام ومقاطع ثم يُجمع؛ 4K ليس مضموناً لكل نموذج." },
    { id: "audio", label: "الصوت والتعليق", configured: has("ELEVENLABS_API_KEY", "ELEVENLABS_DEFAULT_VOICE_ID", "ELEVENLABS_MODEL") || (googleKey && has("GEMINI_TTS_MODEL")), required: ["مزود صوت واحد على الأقل مع صوت ونموذج"], note: "فحص إعدادات فقط." },
    { id: "transcription", label: "تفريغ الصوت", configured: has("DEEPGRAM_API_KEY") || has("ASSEMBLYAI_API_KEY"), required: ["DEEPGRAM_API_KEY أو ASSEMBLYAI_API_KEY"], note: "فحص إعدادات فقط." }
  ];

  const providers: ProviderStatus[] = [
    { id: "openai", name: "OpenAI", configured: has("OPENAI_API_KEY", "OPENAI_MODEL"), integrated: true },
    { id: "anthropic", name: "Anthropic Claude", configured: has("ANTHROPIC_API_KEY", "ANTHROPIC_MODEL"), integrated: true },
    { id: "google", name: "Google Gemini", configured: googleKey && has("GEMINI_MODEL"), integrated: true },
    { id: "mistral", name: "Mistral", configured: has("MISTRAL_API_KEY", "MISTRAL_MODEL"), integrated: true },
    { id: "deepseek", name: "DeepSeek", configured: has("DEEPSEEK_API_KEY", "DEEPSEEK_MODEL"), integrated: true },
    { id: "groq", name: "Groq", configured: has("GROQ_API_KEY", "GROQ_MODEL"), integrated: true },
    { id: "xai", name: "xAI Grok", configured: has("XAI_API_KEY", "XAI_MODEL"), integrated: true },
    { id: "cohere", name: "Cohere", configured: has("COHERE_API_KEY", "COHERE_MODEL"), integrated: true },
    { id: "together", name: "Together AI", configured: has("TOGETHER_API_KEY", "TOGETHER_MODEL"), integrated: true },
    { id: "fireworks", name: "Fireworks AI", configured: has("FIREWORKS_API_KEY", "FIREWORKS_MODEL"), integrated: true },
    { id: "fal", name: "fal.ai (including FLUX endpoints)", configured: has("FAL_KEY"), integrated: true },
    { id: "replicate", name: "Replicate (image models)", configured: has("REPLICATE_API_TOKEN", "REPLICATE_IMAGE_MODEL"), integrated: true },
    { id: "stability", name: "Stability AI", configured: has("STABILITY_API_KEY"), integrated: true },
    { id: "runway", name: "Runway", configured: has("RUNWAY_API_KEY"), integrated: true },
    { id: "luma", name: "Luma", configured: has("LUMA_API_KEY"), integrated: true },
    { id: "kling", name: "Kling", configured: has("KLING_API_KEY"), integrated: true },
    { id: "elevenlabs", name: "ElevenLabs", configured: has("ELEVENLABS_API_KEY"), integrated: true },
    { id: "deepgram", name: "Deepgram", configured: has("DEEPGRAM_API_KEY"), integrated: true },
    { id: "assemblyai", name: "AssemblyAI", configured: has("ASSEMBLYAI_API_KEY"), integrated: true }
  ];

  const configured = checks.filter((item) => item.configured).length;
  const stripeReady = has("STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "STRIPE_PRO_PRICE_ID");
  const tronReady = has("NEXORA_TRON_RECEIVE_ADDRESS", "TRONGRID_API_KEY", "PAYMENT_CRON_SECRET") && serviceConfigured;
  return Response.json({
    service: "NEXORA AI",
    status: configured === checks.length ? "configured" : "needs_setup",
    summary: { configured, total: checks.length },
    checks,
    database: supabaseConfigured && serviceConfigured,
    admin: configuredOwners.length === 1 && serviceConfigured,
    payments: { stripe: stripeReady, tron: tronReady },
    providers,
    auth: {
      email: false,
      google: "requires_supabase_provider_setup",
      microsoft: "requires_supabase_azure_provider_setup",
      apple: "requires_supabase_apple_provider_setup"
    },
    verification: "configuration_only",
    checkedAt: new Date().toISOString(),
    security: "لا يعرض هذا المسار أي قيمة سرية ولا يرسل طلبات مدفوعة إلى مزودي الخدمات."
  }, { headers: { "Cache-Control": "no-store, max-age=0", "X-Content-Type-Options": "nosniff" } });
}
