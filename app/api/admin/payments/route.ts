export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!token || !url || !anon) return Response.json({ error: "سجّل الدخول أولاً." }, { status: 401 });
  try {
    const auth = await fetch(url + "/auth/v1/user", { headers: { apikey: anon, Authorization: "Bearer " + token }, cache: "no-store", signal: AbortSignal.timeout(12000) });
    if (!auth.ok) return Response.json({ error: "الجلسة غير صالحة." }, { status: 401 });
    const user = await auth.json() as { email?: string };
  const admins = (process.env.NEXORA_ADMIN_EMAILS || "").split(",").map((v) => v.trim().toLowerCase()).filter(Boolean);
  if (!user.email || !admins.includes(user.email.toLowerCase())) return Response.json({ error: "غير مصرح." }, { status: 403 });
  if (!key) return Response.json({ error: "مفتاح قاعدة البيانات غير مهيأ." }, { status: 503 });
  const res = await fetch(url + "/rest/v1/payment_invoices?select=id,owner_id,package_code,credits,usd_price,usdt_amount,status,txid,sender_address,created_at,paid_at&order=created_at.desc&limit=100", {
    headers: { apikey: key, Authorization: "Bearer " + key }, cache: "no-store", signal: AbortSignal.timeout(15000)
  });
  if (!res.ok) return Response.json({ error: "تعذر تحميل سجل المدفوعات." }, { status: 502 });
    return Response.json({ payments: await res.json() }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "تعذر الاتصال بخدمة المدفوعات. حاول مجدداً لاحقاً." }, { status: 503 });
  }
}
