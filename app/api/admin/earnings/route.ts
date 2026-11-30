import { isNexoraOwner } from "../../../../lib/server/admin-auth";
export const dynamic = "force-dynamic";

async function authorize(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\\s+/i, "");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\\/+$/, "");
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!token || !url || !anon) return { error: "سجّل الدخول أولاً.", status: 401 };
  try {
    const response = await fetch(url + "/auth/v1/user", { headers: { apikey: anon, Authorization: "Bearer " + token }, cache: "no-store", signal: AbortSignal.timeout(10000) });
    if (!response.ok) return { error: "الجلسة غير صالحة.", status: 401 };
    const user = await response.json() as { email?: string };
    if (!isNexoraOwner(user.email)) return { error: "هذه البيانات مخصصة لمالك المنصة فقط.", status: 403 };
    if (!key) return { error: "مفتاح قاعدة البيانات غير مهيأ.", status: 503 };
    return { url, key };
  } catch { return { error: "تعذر التحقق من الجلسة.", status: 503 }; }
}

export async function GET(request: Request) {
  const auth = await authorize(request);
  if ("error" in auth) return Response.json({ error: auth.error }, { status: auth.status });
  try {
    const headers = { apikey: auth.key, Authorization: "Bearer " + auth.key };
    const [paidResponse, payoutsResponse] = await Promise.all([
      fetch(auth.url + "/rest/v1/payment_invoices?select=usdt_amount&status=eq.paid", { headers, cache: "no-store", signal: AbortSignal.timeout(12000) }),
      fetch(auth.url + "/rest/v1/owner_payout_requests?select=id,amount_usdt,payout_address,status,txid,note,created_at,paid_at&order=created_at.desc&limit=100", { headers, cache: "no-store", signal: AbortSignal.timeout(12000) })
    ]);
    if (!paidResponse.ok || !payoutsResponse.ok) return Response.json({ error: "تعذر تحميل دفتر الأرباح. تحقق من تطبيق migration الخاصة بالسحوبات." }, { status: 503 });
    const invoices = await paidResponse.json() as { usdt_amount: string | number }[];
    const payouts = await payoutsResponse.json() as { amount_usdt: string | number; status: string }[];
    const gross = invoices.reduce((sum, row) => sum + Number(row.usdt_amount), 0);
    const reserved = payouts.filter((row) => ["requested","approved","paid"].includes(row.status)).reduce((sum,row)=>sum+Number(row.amount_usdt),0);
    const paidOut = payouts.filter((row)=>row.status==="paid").reduce((sum,row)=>sum+Number(row.amount_usdt),0);
    return Response.json({ totals: { gross, reserved, paidOut, available: Math.max(0,gross-reserved) }, payouts }, { headers: { "Cache-Control": "no-store" } });
  } catch { return Response.json({ error: "حدث خطأ أثناء تحميل الأرباح." }, { status: 500 }); }
}

export async function POST(request: Request) {
  const auth = await authorize(request);
  if ("error" in auth) return Response.json({ error: auth.error }, { status: auth.status });
  let body: any;
  try { body = await request.json(); } catch { return Response.json({ error: "طلب غير صالح." }, { status: 400 }); }
  const headers = { apikey: auth.key, Authorization: "Bearer " + auth.key, "Content-Type": "application/json" };
  try {
    let rpc: string, args: Record<string, unknown>;
    if (body.action === "request") {
      const amount = Number(body.amount);
      if (!Number.isFinite(amount) || amount <= 0 || Math.round(amount * 1e6) !== amount * 1e6) return Response.json({ error: "أدخل مبلغاً صحيحاً حتى 6 منازل عشرية." }, { status: 400 });
      if (typeof body.address !== "string" || !/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(body.address)) return Response.json({ error: "عنوان محفظة TRON غير صالح." }, { status: 400 });
      rpc = "nexora_owner_request_payout"; args = { p_amount: amount, p_address: body.address };
    } else {
      if (!["approved","paid","rejected"].includes(body.action) || typeof body.id !== "string" || !/^[0-9a-f-]{36}$/i.test(body.id)) return Response.json({ error: "إجراء السحب غير صالح." }, { status: 400 });
      if (body.action === "paid" && (typeof body.txid !== "string" || !/^[0-9a-f]{64}$/i.test(body.txid))) return Response.json({ error: "أدخل TXID صحيحاً بعد تنفيذ التحويل يدوياً." }, { status: 400 });
      rpc = "nexora_owner_update_payout"; args = { p_id: body.id, p_status: body.action, p_txid: body.txid || null, p_note: typeof body.note === "string" ? body.note.slice(0,240) : null };
    }
    const response = await fetch(auth.url + "/rest/v1/rpc/" + rpc, { method: "POST", headers, body: JSON.stringify(args), cache: "no-store", signal: AbortSignal.timeout(15000) });
    const result = await response.json().catch(()=>null);
    if (!response.ok) return Response.json({ error: typeof result?.message === "string" ? result.message : "رفضت قاعدة البيانات تنفيذ العملية." }, { status: response.status === 400 ? 409 : 502 });
    return Response.json({ result });
  } catch { return Response.json({ error: "تعذر تنفيذ طلب السحب." }, { status: 503 }); }
}
