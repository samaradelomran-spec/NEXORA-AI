export const dynamic = "force-dynamic";

type HealthCheck = {
  id: string;
  label: string;
  ok: boolean;
  detail: string;
  latencyMs: number | null;
};

async function authenticateAdmin(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\\s+/i, "");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\\/+$/, "");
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
    const admins = (process.env.NEXORA_ADMIN_EMAILS || "").split(",").map((value) => value.trim().toLowerCase()).filter(Boolean);
    if (!user.email || !admins.includes(user.email.toLowerCase())) return { error: "غير مصرح.", status: 403 as const };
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
    probe("plan-limits", "حدود الخطط", base + "/rest/v1/plan_limits?select=plan&limit=1", headers, "تعذر الاتصال بجدول plan_limits."),
    probe("storage", "التخزين السحابي", base + "/storage/v1/bucket", headers, "تعذر الاتصال بخدمة التخزين.")
  ]);

  const passed = checks.filter((check) => check.ok).length;
  const status = passed === checks.length ? "healthy" : passed > 0 ? "degraded" : "unavailable";
  return Response.json({
    status,
    summary: { passed, total: checks.length },
    checks,
    checkedAt: new Date().toISOString(),
    note: "هذا اختبار وصول فعلي إلى واجهات Supabase والجداول المحددة. لا ينفذ عمليات كتابة أو دفع أو توليد، ولا يثبت صلاحية مفاتيح مزودي الذكاء الاصطناعي."
  }, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
      "X-Content-Type-Options": "nosniff"
    }
  });
}
