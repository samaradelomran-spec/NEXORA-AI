import { isNexoraOwner } from "../../../../lib/server/admin-auth";
export const dynamic = "force-dynamic";

async function authorize(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "");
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
    const [summaryResponse, payoutsResponse] = await Promise.all([
      fetch(auth.url + "/rest/v1/rpc/nexora_owner_earnings_summary", { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: "{}", cache: "no-store", signal: AbortSignal.timeout(12000) }),
      fetch(auth.url + "/rest/v1/owner_payout_requests?select=id,amount_usdt,payout_address,status,txid,note,created_at,paid_at&order=created_at.desc&limit=100", { headers, cache: "no-store", signal: AbortSignal.timeout(12000) })
    ]);
    if (!summaryResponse.ok || !payoutsResponse.ok) return Response.json({ error: "تعذر تحميل دفتر الأرباح. تحقق من تطبيق migrations الخاصة بالسحوبات." }, { status: 503 });
    const summary = await summaryResponse.json() as { gross: string|number; reserved: string|number; paid_out: string|number };
    const payouts = await payoutsResponse.json();
    const gross = Number(summary.gross || 0);
    const reserved = Number(summary.reserved || 0);
    const paidOut = Number(summary.paid_out || 0);
    return Response.json({ totals: { gross, reserved, paidOut, available: Math.max(0,gross-reserved) }, payouts }, { headers: { "Cache-Control": "no-store" } });
  } catch { return Response.json({ error: "حدث خطأ أثناء تحميل الأرباح." }, { status: 500 }); }
}


const USDT_CONTRACT = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";
function toUsdtMicros(value: string): bigint | null {
  const match = value.match(/^(\d+)(?:\.(\d{1,6}))?$/);
  if (!match) return null;
  return BigInt(match[1]) * BigInt("1000000") + BigInt((match[2] || "").padEnd(6, "0") || "0");
}
async function verifyConfirmedUsdtPayout(txid: string, address: string, amount: string) {
  const expected = toUsdtMicros(amount);
  if (expected === null) return false;
  const apiKey = process.env.TRONGRID_API_KEY;
  if (!apiKey) throw new Error("TRONGRID_API_KEY غير مهيأ؛ لا يمكن التحقق من التحويل على الشبكة.");
  const expectedSender = process.env.NEXORA_TRON_PAYOUT_FROM_ADDRESS;
  if (!expectedSender || !/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(expectedSender)) {
    throw new Error("يجب ضبط NEXORA_TRON_PAYOUT_FROM_ADDRESS بعنوان محفظة الخزينة المرسلة قبل اعتماد السحب.");
  }
  let fingerprint = "";
  for (let page = 0; page < 10; page++) {
    const query = new URLSearchParams({ only_confirmed: "true", only_to: "true", contract_address: USDT_CONTRACT, limit: "200" });
    if (fingerprint) query.set("fingerprint", fingerprint);
    const response = await fetch("https://api.trongrid.io/v1/accounts/" + encodeURIComponent(address) + "/transactions/trc20?" + query.toString(), {
      headers: { accept: "application/json", "TRON-PRO-API-KEY": apiKey },
      cache: "no-store", signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) throw new Error("تعذر التحقق من التحويل المؤكد عبر TronGrid.");
    const payload = await response.json() as { data?: Array<{ transaction_id?: string; type?: string; from?: string; to?: string; value?: string; token_info?: { address?: string; decimals?: number } }>; meta?: { fingerprint?: string } };
    const transfer = (payload.data || []).find((item) =>
      item.transaction_id?.toLowerCase() === txid.toLowerCase()
      && item.type === "Transfer"
      && item.from === expectedSender
      && item.to === address
      && item.token_info?.address === USDT_CONTRACT
      && item.token_info?.decimals === 6
      && item.value === expected.toString()
    );
    if (transfer) return true;
    const next = payload.meta?.fingerprint;
    if (!next || next === fingerprint) break;
    fingerprint = next;
  }
  return false;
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
      if (body.action === "paid") {
        const payoutResponse = await fetch(auth.url + "/rest/v1/owner_payout_requests?select=id,amount_usdt,payout_address,status&id=eq." + encodeURIComponent(body.id) + "&limit=1", { headers: { apikey: auth.key, Authorization: "Bearer " + auth.key }, cache: "no-store", signal: AbortSignal.timeout(12000) });
        if (!payoutResponse.ok) return Response.json({ error: "تعذر قراءة طلب السحب قبل التحقق من التحويل." }, { status: 502 });
        const rows = await payoutResponse.json() as Array<{ id:string; amount_usdt:string; payout_address:string; status:string }>;
        const payout = rows[0];
        if (!payout || !["requested","approved"].includes(payout.status)) return Response.json({ error: "طلب السحب غير موجود أو مغلق." }, { status: 409 });
        let verified = false;
        try { verified = await verifyConfirmedUsdtPayout(body.txid, payout.payout_address, String(payout.amount_usdt)); }
        catch (error) { return Response.json({ error: error instanceof Error ? error.message : "تعذر التحقق من التحويل." }, { status: 503 }); }
        if (!verified) return Response.json({ error: "لم نعثر على تحويل USDT TRC20 مؤكّد يطابق TXID والمحفظة والمبلغ بالكامل. لم نغيّر حالة الطلب." }, { status: 409 });
      }
      rpc = "nexora_owner_update_payout"; args = { p_id: body.id, p_status: body.action, p_txid: body.txid || null, p_note: typeof body.note === "string" ? body.note.slice(0,240) : null };
    }
    const response = await fetch(auth.url + "/rest/v1/rpc/" + rpc, { method: "POST", headers, body: JSON.stringify(args), cache: "no-store", signal: AbortSignal.timeout(15000) });
    const result = await response.json().catch(()=>null);
    if (!response.ok) return Response.json({ error: typeof result?.message === "string" ? result.message : "رفضت قاعدة البيانات تنفيذ العملية." }, { status: response.status === 400 ? 409 : 502 });
    return Response.json({ result });
  } catch { return Response.json({ error: "تعذر تنفيذ طلب السحب." }, { status: 503 }); }
}
