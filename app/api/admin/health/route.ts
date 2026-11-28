export const dynamic = "force-dynamic";

type Probe = { id: string; label: string; ok: boolean; detail: string; latencyMs: number | null };

async function currentUser(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\\s+/i, "");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!token || !url || !anon) return null;
  const response = await fetch(url + "/auth/v1/user", {
    headers: { apikey: anon, Authorization: "Bearer " + token },
    cache: "no-store",
    signal: AbortSignal.timeout(8000)
  });
  if (!response.ok) return null;
  return await response.json() as { id: string; email?: string };
}

async function probe(id: string, label: string, url: string, key: string, path: string): Promise<Probe> {
  const started = Date.now();
  try {
    const response = await fetch(url + path, {
      headers: { apikey: key, Authorization: "Bearer " + key },
      cache: "no-store",
      signal: AbortSignal.timeout(8000)
    });
    return {
      id, label, ok: response.ok,
      detail: response.ok ? "الاتصال ناجح" : "HTTP " + response.status + " — تحقق من الجدول أو إعدادات Supabase",
      latencyMs: Date.now() - started
    };
  } catch {
    return { id, label, ok: false, detail: "تعذر الاتصال أو انتهت المهلة", latencyMs: Date.now() - started };
  }
}

export async function POST(request: Request) {
  const user = await currentUser(request);
  if (!user?.email) return Response.json({ error: "سجّل الدخول أولاً." }, { status: 401 });
  const admins = (process.env.NEXORA_ADMIN_EMAILS || "").split(",").map((value) => value.trim().toLowerCase()).filter(Boolean);
  if (!admins.includes(user.email.toLowerCase())) return Response.json({ error: "هذه العملية للمسؤولين فقط." }, { status: 403 });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return Response.json({ error: "إعداد Supabase الإداري غير مكتمل." }, { status: 503 });

  const checks = await Promise.all([
    probe("profiles", "ملفات المستخدمين", url, key, "/rest/v1/profiles?select=id&limit=1"),
    probe("subscriptions", "الاشتراكات", url, key, "/rest/v1/subscriptions?select=owner_id&limit=1"),
    probe("generation_jobs", "سجل مهام التوليد", url, key, "/rest/v1/generation_jobs?select=id&limit=1"),
    probe("plan_limits", "حدود الاستخدام", url, key, "/rest/v1/plan_limits?select=plan&limit=1"),
    probe("credit_accounts", "محافظ النقاط", url, key, "/rest/v1/credit_accounts?select=owner_id&limit=1"),
    probe("credit_transactions", "سجل معاملات النقاط", url, key, "/rest/v1/credit_transactions?select=id&limit=1"),
    probe("payment_invoices", "فواتير USDT", url, key, "/rest/v1/payment_invoices?select=id&limit=1"),
    probe("storage", "التخزين السحابي", url, key, "/storage/v1/bucket/nexora-files")
  ]);
  const passed = checks.filter((item) => item.ok).length;
  return Response.json({
    status: passed === checks.length ? "healthy" : passed > 0 ? "degraded" : "unavailable",
    summary: { passed, total: checks.length },
    checks,
    checkedAt: new Date().toISOString(),
    note: "هذا اختبار اتصال فعلي للجداول والتخزين، ولا يختبر إنشاء محتوى مدفوع أو صلاحية مفاتيح مزودي الذكاء الاصطناعي."
  }, { headers: { "Cache-Control": "no-store" } });
}
