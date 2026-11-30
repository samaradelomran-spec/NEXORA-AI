import { isNexoraOwner } from "../../../../lib/server/admin-auth";
export const dynamic = "force-dynamic";

type HealthCheck = {
  id: string;
  label: string;
  ok: boolean;
  detail: string;
  latencyMs: number | null;
};

async function authenticateAdmin(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "");
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!token || !url || !anon) return { error: "سجّل الدخول أولاً.", status: 401 as const };
  try {
    const response = await fetch(url + "/auth/v1/user", {
      headers: { apikey: anon, Authorization: "Bearer " + token },
      cache: "no-store",
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) return { error: "الجلسة غير صالحة.", status: 401 as const };
    const user = await response.json() as { email?: string };
    if (!isNexoraOwner(user.email)) return { error: "غير مصرح: هذه الوظيفة لمالك المنصة فقط.", status: 403 as const };
    return { url, serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || "" };
  } catch {
    return { error: "تعذر التحقق من جلسة المسؤول.", status: 503 as const };
  }
}

async function probe(
  id: string,
  label: string,
  url: string,
  headers: Record<string, string>,
  missingDetail: string
): Promise<HealthCheck> {
  const started = Date.now();
  try {
    const response = await fetch(url, {
      method: "GET",
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(9000)
    });
    const latencyMs = Date.now() - started;
    if (!response.ok) {
      const detail = response.status === 404
        ? "المورد غير موجود؛ تحقق من تطبيق migrations."
        : response.status === 401 || response.status === 403
          ? "رفضت قاعدة البيانات صلاحية الوصول."
          : "أعاد الخادم HTTP " + response.status + ".";
      return { id, label, ok: false, detail, latencyMs };
    }
    await response.body?.cancel().catch(() => undefined);
    return { id, label, ok: true, detail: "الاتصال ناجح؛ تم فحص الوصول فقط دون قراءة بيانات المستخدمين.", latencyMs };
  } catch {
    return { id, label, ok: false, detail: missingDetail, latencyMs: Date.now() - started };
  }
}


async function probeProvider(
  id: string,
  label: string,
  endpoint: string,
  headers: Record<string, string>,
  configured: boolean
): Promise<HealthCheck> {
  const started = Date.now();
  if (!configured) {
    return { id, label, ok: false, detail: "مفتاح المزود أو إعداد النموذج غير موجود في بيئة الخادم.", latencyMs: null };
  }

  // Two independent, non-billable model-list requests reduce false positives from a single transient response.
  const attempts: Array<{ ok: boolean; status: number | null }> = [];
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(endpoint, {
        method: "GET",
        headers,
        cache: "no-store",
        signal: AbortSignal.timeout(9000)
      });
      await response.body?.cancel().catch(() => undefined);
      attempts.push({ ok: response.ok, status: response.status });
    } catch {
      attempts.push({ ok: false, status: null });
    }
  }

  const latencyMs = Date.now() - started;
  const passed = attempts.filter((attempt) => attempt.ok).length;
  if (passed === 2) {
    return { id, label, ok: true, detail: "نجح اختبارا اتصال API غير المدفوعان مرتين متتاليتين لقراءة قائمة النماذج؛ لم يتم إنشاء محتوى أو استهلاك رصيد توليد.", latencyMs };
  }
  const statuses = attempts.map((attempt) => attempt.status === null ? "timeout" : "HTTP " + attempt.status).join(" / ");
  const authRejected = attempts.some((attempt) => attempt.status === 401 || attempt.status === 403);
  const rateLimited = attempts.some((attempt) => attempt.status === 429);
  return {
    id,
    label,
    ok: false,
    detail: "نجح " + passed + " من أصل اختبارَي الاتصال. " + (authRejected ? "رفض المزود المفتاح أو صلاحيات الحساب." : rateLimited ? "وصل المزود إلى حد الطلبات المؤقت." : "الاستجابات: " + statuses + "."),
    latencyMs
  };
}

async function probeQuotaRpc(base: string, headers: Record<string, string>): Promise<HealthCheck> {
  const started = Date.now();
  try {
    const response = await fetch(base + "/rest/v1/rpc/nexora_reserve_generation_job", {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        p_owner_id: null,
        p_service_type: "",
        p_prompt: "",
        p_daily_limit: -1,
        p_request_id: null
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(9000)
    });
    const body = await response.text().catch(() => "");
    const latencyMs = Date.now() - started;
    if (response.status === 400 && body.includes("Invalid generation reservation arguments")) {
      return { id: "generation-quota-rpc", label: "حجز حد التوليد الذري", ok: true, detail: "الدالة موجودة وقابلة للاستدعاء بمفتاح الخادم؛ رُفضت مدخلات الاختبار غير الصالحة كما هو متوقع.", latencyMs };
    }
    if (response.status === 404 || body.includes("PGRST202") || body.includes("Could not find the function")) {
      return { id: "generation-quota-rpc", label: "حجز حد التوليد الذري", ok: false, detail: "دالة الحجز غير موجودة أو لم تُحدّث واجهة PostgREST بعد.", latencyMs };
    }
    return { id: "generation-quota-rpc", label: "حجز حد التوليد الذري", ok: false, detail: "لم يرجع اختبار الدالة النتيجة المتوقعة؛ راجع ترحيل قاعدة البيانات والصلاحيات.", latencyMs };
  } catch {
    return { id: "generation-quota-rpc", label: "حجز حد التوليد الذري", ok: false, detail: "تعذر الاتصال بدالة حجز حد التوليد.", latencyMs: Date.now() - started };
  }
}

async function probeOwnerPayoutRpc(base: string, headers: Record<string, string>): Promise<HealthCheck> {
  const started = Date.now();
  try {
    const response = await fetch(base + "/rest/v1/rpc/nexora_owner_earnings_summary", {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: "{}",
      cache: "no-store",
      signal: AbortSignal.timeout(9000)
    });
    const latencyMs = Date.now() - started;
    if (!response.ok) {
      await response.body?.cancel().catch(() => undefined);
      return { id: "owner-earnings-rpc", label: "حساب دفتر أرباح المالك", ok: false, detail: response.status === 404 ? "دالة ملخص الأرباح غير موجودة؛ تحقق من تطبيق migration." : "تعذر تنفيذ فحص دالة دفتر الأرباح (HTTP " + response.status + ").", latencyMs };
    }
    const data = await response.json() as { gross?: unknown; reserved?: unknown; paid_out?: unknown };
    const valid = ["gross", "reserved", "paid_out"].every((key) => typeof data[key as keyof typeof data] === "string" || typeof data[key as keyof typeof data] === "number");
    return { id: "owner-earnings-rpc", label: "حساب دفتر أرباح المالك", ok: valid, detail: valid ? "دالة تجميع الأرباح تعمل وأعادت الحقول المطلوبة دون كشف بيانات الفواتير." : "استجابة دالة الأرباح لا تطابق البنية المتوقعة.", latencyMs };
  } catch {
    return { id: "owner-earnings-rpc", label: "حساب دفتر أرباح المالك", ok: false, detail: "تعذر الاتصال بدالة تجميع أرباح المالك.", latencyMs: Date.now() - started };
  }
}

async function probeQuotaColumn(base: string, headers: Record<string, string>): Promise<HealthCheck> {
  const started = Date.now();
  try {
    const response = await fetch(base + "/rest/v1/generation_jobs?select=id,request_id&limit=0", {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(9000)
    });
    const latencyMs = Date.now() - started;
    return response.ok
      ? { id: "generation-request-id", label: "معرّف منع تكرار التوليد", ok: true, detail: "عمود request_id متاح في جدول مهام التوليد.", latencyMs }
      : { id: "generation-request-id", label: "معرّف منع تكرار التوليد", ok: false, detail: response.status === 400 ? "عمود request_id غير موجود؛ يلزم تطبيق ترحيل حجز الحد الذري." : "تعذر التحقق من عمود request_id.", latencyMs };
  } catch {
    return { id: "generation-request-id", label: "معرّف منع تكرار التوليد", ok: false, detail: "تعذر الاتصال بجدول مهام التوليد.", latencyMs: Date.now() - started };
  }
}

export async function POST(request: Request) {
  const auth = await authenticateAdmin(request);
  if ("error" in auth) return Response.json({ error: auth.error }, { status: auth.status });
  if (!auth.serviceKey) return Response.json({ error: "مفتاح خدمة Supabase غير مهيأ على الخادم." }, { status: 503 });

  const base = auth.url;
  const headers = {
    apikey: auth.serviceKey,
    Authorization: "Bearer " + auth.serviceKey,
    Accept: "application/json"
  };
  const checks = await Promise.all([
    probe("profiles", "ملفات المستخدمين", base + "/rest/v1/profiles?select=id&limit=1", headers, "تعذر الاتصال بجدول profiles."),
    probe("subscriptions", "الاشتراكات", base + "/rest/v1/subscriptions?select=owner_id&limit=1", headers, "تعذر الاتصال بجدول subscriptions."),
    probe("generation-jobs", "مهام التوليد", base + "/rest/v1/generation_jobs?select=id&limit=1", headers, "تعذر الاتصال بجدول generation_jobs."),
    probe("credit-accounts", "محافظ النقاط", base + "/rest/v1/credit_accounts?select=owner_id&limit=1", headers, "تعذر الاتصال بجدول credit_accounts."),
    probe("credit-transactions", "سجل حركات النقاط", base + "/rest/v1/credit_transactions?select=id&limit=1", headers, "تعذر الاتصال بجدول credit_transactions."),
    probe("payment-invoices", "فواتير الدفع", base + "/rest/v1/payment_invoices?select=id&limit=1", headers, "تعذر الاتصال بجدول payment_invoices."),
    probe("owner-payout-requests", "طلبات سحب المالك", base + "/rest/v1/owner_payout_requests?select=id&limit=1", headers, "تعذر الاتصال بجدول owner_payout_requests."),
    probeOwnerPayoutRpc(base, headers),
    probe("plan-limits", "حدود الخطط", base + "/rest/v1/plan_limits?select=plan&limit=1", headers, "تعذر الاتصال بجدول plan_limits."),
    probeQuotaColumn(base, headers),
    probeQuotaRpc(base, headers),
    probe("storage", "التخزين السحابي", base + "/storage/v1/bucket", headers, "تعذر الاتصال بخدمة التخزين."),
    probeProvider("provider-openai", "OpenAI API", "https://api.openai.com/v1/models", { Authorization: "Bearer " + (process.env.OPENAI_API_KEY || "") }, Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_MODEL)),
    probeProvider("provider-anthropic", "Anthropic API", "https://api.anthropic.com/v1/models", { "x-api-key": process.env.ANTHROPIC_API_KEY || "", "anthropic-version": "2023-06-01" }, Boolean(process.env.ANTHROPIC_API_KEY && process.env.ANTHROPIC_MODEL)),
    probeProvider("provider-google", "Google Gemini API", "https://generativelanguage.googleapis.com/v1beta/models", { "x-goog-api-key": process.env.GOOGLE_AI_API_KEY || process.env.GEMINI_API_KEY || "" }, Boolean((process.env.GOOGLE_AI_API_KEY || process.env.GEMINI_API_KEY) && process.env.GEMINI_MODEL)),
    probeProvider("provider-mistral", "Mistral API", "https://api.mistral.ai/v1/models", { Authorization: "Bearer " + (process.env.MISTRAL_API_KEY || "") }, Boolean(process.env.MISTRAL_API_KEY && process.env.MISTRAL_MODEL)),
    probeProvider("provider-deepseek", "DeepSeek API", "https://api.deepseek.com/models", { Authorization: "Bearer " + (process.env.DEEPSEEK_API_KEY || "") }, Boolean(process.env.DEEPSEEK_API_KEY && process.env.DEEPSEEK_MODEL)),
    probeProvider("provider-groq", "Groq API", "https://api.groq.com/openai/v1/models", { Authorization: "Bearer " + (process.env.GROQ_API_KEY || "") }, Boolean(process.env.GROQ_API_KEY && process.env.GROQ_MODEL)),
    probeProvider("provider-xai", "xAI API", "https://api.x.ai/v1/models", { Authorization: "Bearer " + (process.env.XAI_API_KEY || "") }, Boolean(process.env.XAI_API_KEY && process.env.XAI_MODEL)),
    probeProvider("provider-cohere", "Cohere API", "https://api.cohere.com/v2/models", { Authorization: "Bearer " + (process.env.COHERE_API_KEY || "") }, Boolean(process.env.COHERE_API_KEY && process.env.COHERE_MODEL)),
    probeProvider("provider-together", "Together AI API", "https://api.together.xyz/v1/models", { Authorization: "Bearer " + (process.env.TOGETHER_API_KEY || "") }, Boolean(process.env.TOGETHER_API_KEY && process.env.TOGETHER_MODEL)),
    probeProvider("provider-fireworks", "Fireworks AI API", "https://api.fireworks.ai/inference/v1/models", { Authorization: "Bearer " + (process.env.FIREWORKS_API_KEY || "") }, Boolean(process.env.FIREWORKS_API_KEY && process.env.FIREWORKS_MODEL))
  ]);

  const passed = checks.filter((check) => check.ok).length;
  const status = passed === checks.length ? "healthy" : passed > 0 ? "degraded" : "unavailable";
  return Response.json({
    status,
    summary: { passed, total: checks.length },
    checks,
    checkedAt: new Date().toISOString(),
    note: "هذا اختبار وصول فعلي إلى Supabase، كما يفحص اتصال مزودي النماذج عبر طلبات GET غير مدفوعة عندما تكون مفاتيحهم مهيأة. لا ينفذ عمليات كتابة أو دفع أو توليد، ونجاح الاتصال لا يضمن أن كل نموذج متاح للتوليد."
  }, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
      "X-Content-Type-Options": "nosniff"
    }
  });
}
