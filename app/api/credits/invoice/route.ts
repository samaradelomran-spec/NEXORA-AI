export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\\s+/i, "");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!token || !url || !anon || !key) return Response.json({ error: "سجّل الدخول أولاً." }, { status: 401 });
  const auth = await fetch(url + "/auth/v1/user", { headers: { apikey: anon, Authorization: "Bearer " + token }, cache: "no-store" });
  if (!auth.ok) return Response.json({ error: "الجلسة غير صالحة." }, { status: 401 });
  const user = await auth.json() as { id: string };
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return Response.json({ error: "رقم الفاتورة غير صالح." }, { status: 400 });
  const res = await fetch(url + "/rest/v1/payment_invoices?id=eq." + id + "&owner_id=eq." + user.id + "&select=id,status,usdt_amount,credits,expires_at,txid,paid_at&limit=1", {
    headers: { apikey: key, Authorization: "Bearer " + key }, cache: "no-store"
  });
  if (!res.ok) return Response.json({ error: "تعذر قراءة حالة الفاتورة." }, { status: 502 });
  const rows = await res.json();
  if (!rows[0]) return Response.json({ error: "الفاتورة غير موجودة." }, { status: 404 });
  return Response.json({ invoice: rows[0] }, { headers: { "Cache-Control": "no-store" } });
}
