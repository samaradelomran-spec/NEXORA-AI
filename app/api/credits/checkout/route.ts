import { randomInt } from "node:crypto";
export const dynamic = "force-dynamic";
const PACKAGES = {
  starter: { credits: 30, usd: "4.00" },
  creator: { credits: 2500, usd: "35.00" },
  pro: { credits: 5000, usd: "62.00" }
} as const;
async function getUser(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!token || !url || !anon) return null;
  try {
    const res = await fetch(url + "/auth/v1/user", { headers: { apikey: anon, Authorization: "Bearer " + token }, cache: "no-store", signal: AbortSignal.timeout(10000) });
    return res.ok ? await res.json() as { id: string; email?: string } : null;
  } catch {
    return null;
  }
}
export async function POST(request: Request) {
  const user = await getUser(request);
  if (!user) return Response.json({ error: "تعذر التحقق من الجلسة. سجّل الدخول مجدداً أو حاول لاحقاً." }, { status: 401 });
  const wallet = process.env.NEXORA_TRON_RECEIVE_ADDRESS || "";
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(wallet) || !url || !key) return Response.json({ error: "الدفع غير مهيأ بعد. يلزم إعداد عنوان الاستقبال ومفتاح قاعدة البيانات على الخادم." }, { status: 503 });
  let body: { package?: keyof typeof PACKAGES };
  try { body = await request.json(); } catch { return Response.json({ error: "طلب غير صالح." }, { status: 400 }); }
  const pack = body.package ? PACKAGES[body.package] : null;
  if (!pack) return Response.json({ error: "الباقة غير صحيحة." }, { status: 400 });
  const headers = { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json", Prefer: "return=representation" };
  try {
    for (let attempt = 0; attempt < 8; attempt++) {
      const suffix = randomInt(1, 999999);
      const amount = (Number(pack.usd) + suffix / 1_000_000).toFixed(6);
      const res = await fetch(url + "/rest/v1/payment_invoices", { method: "POST", headers, body: JSON.stringify({
        owner_id: user.id, package_code: body.package, credits: pack.credits, usd_price: pack.usd, usdt_amount: amount
      }), cache: "no-store", signal: AbortSignal.timeout(15000) });
      if (res.ok) {
        const rows = await res.json();
        const invoice = rows?.[0];
        if (!invoice?.id || !invoice?.expires_at || !invoice?.usdt_amount) return Response.json({ error: "تم إنشاء الفاتورة لكن تعذر قراءة تفاصيلها. راجع سجل الفواتير قبل إعادة المحاولة." }, { status: 502 });
        return Response.json({ invoice: { id: invoice.id, package: body.package, credits: pack.credits, usdPrice: pack.usd, amount: invoice.usdt_amount, expiresAt: invoice.expires_at }, wallet, network: "TRON (TRC20)", token: "USDT" }, { headers: { "Cache-Control": "no-store" } });
      }
      const failureText = await res.text().catch(() => "");
      let failure: { code?: string; message?: string; details?: string } = {};
      try { failure = JSON.parse(failureText); } catch { /* Keep the response generic below. */ }
      const amountCollision = res.status === 409 &&
        failure.code === "23505" &&
        /payment_invoices_usdt_amount_uidx|usdt_amount/i.test((failure.message || "") + " " + (failure.details || ""));
      if (!amountCollision) return Response.json({ error: "تعذر إنشاء فاتورة الدفع. تحقق من إعدادات الفواتير أو حاول لاحقاً." }, { status: res.status === 409 ? 409 : 502 });
    }
    return Response.json({ error: "تعذر حجز مبلغ فريد الآن. حاول مجدداً." }, { status: 503 });
  } catch {
    return Response.json({ error: "انقطع الاتصال أثناء إنشاء الفاتورة. تحقق من سجل الفواتير قبل إعادة المحاولة لتجنب إنشاء طلب مكرر." }, { status: 503 });
  }
}
