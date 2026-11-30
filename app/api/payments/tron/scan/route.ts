import { timingSafeEqual } from "node:crypto";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
const TOKEN = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";
function micros(value: string | number) {
  const [whole, fraction = ""] = String(value).split(".");
  return BigInt(whole || "0") * BigInt(1000000) + BigInt((fraction + "000000").slice(0, 6));
}
export async function GET(request: Request) {
  const secret = process.env.PAYMENT_CRON_SECRET;
  const auth = request.headers.get("authorization") || "";
  const supplied = auth.startsWith("Bearer ") ? Buffer.from(auth.slice(7), "utf8") : Buffer.alloc(0);
  const expected = Buffer.from(secret || "", "utf8");
  const authorized = Boolean(secret && supplied.length === expected.length && timingSafeEqual(supplied, expected));
  if (!authorized) return Response.json({ error: "غير مصرح." }, { status: 401 });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const wallet = process.env.NEXORA_TRON_RECEIVE_ADDRESS, tronKey = process.env.TRONGRID_API_KEY;
  if (!url || !key || !wallet || !tronKey) return Response.json({ error: "إعداد مراقبة TRON غير مكتمل." }, { status: 503 });
  const headers = { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" };
  // Include recently expired invoices too: the cron may run after the 45-minute invoice window.\n  // The chain timestamp is still checked against each invoice window before settlement.\n  const pendingRes = await fetch(url + "/rest/v1/payment_invoices?status=eq.pending&select=id,usdt_amount,created_at,expires_at&order=created_at.asc&limit=200", { headers, cache: "no-store", signal: AbortSignal.timeout(12000) });
  if (!pendingRes.ok) return Response.json({ error: "تعذر تحميل الفواتير المعلقة." }, { status: 502 });
  const pending = await pendingRes.json() as Array<{id:string;usdt_amount:string;created_at:string;expires_at:string}>;
  const expireRes = await fetch(url + "/rest/v1/payment_invoices?status=eq.pending&expires_at=lte." + encodeURIComponent(new Date().toISOString()), {
    method: "PATCH", headers: { ...headers, Prefer: "return=minimal" }, body: JSON.stringify({ status: "expired" }), cache: "no-store", signal: AbortSignal.timeout(12000)
  });
  if (!expireRes.ok) return Response.json({ error: "تعذر تحديث الفواتير المنتهية." }, { status: 502 });
  if (!pending.length) return Response.json({ scanned: 0, settled: 0 });
  const api = new URL("https://api.trongrid.io/v1/accounts/" + encodeURIComponent(wallet) + "/transactions/trc20");
  api.searchParams.set("only_confirmed", "true"); api.searchParams.set("only_to", "true"); api.searchParams.set("limit", "200"); api.searchParams.set("contract_address", TOKEN); api.searchParams.set("min_timestamp", String(Date.parse(pending[0].created_at)));
  let settled = 0;
  let scanned = 0;
  let pages = 0;
  let fingerprint = "";
  for (let page = 0; page < 10; page++) {
    if (fingerprint) api.searchParams.set("fingerprint", fingerprint);
    const chainRes = await fetch(api, { headers: { "TRON-PRO-API-KEY": tronKey }, cache: "no-store", signal: AbortSignal.timeout(12000) });
    if (!chainRes.ok) return Response.json({ error: "تعذر قراءة سجل TRON. تحقق من مفتاح TronGrid." }, { status: 502 });
    const chain = await chainRes.json() as {
      data?: Array<{type?:string;transaction_id?:string;txID?:string;from?:string;to?:string;value?:string;block_timestamp?:number;token_info?:{address?:string;decimals?:number}}>;
      meta?: { fingerprint?: string };
    };
    const transactions = chain.data || [];
    scanned += transactions.length;
    pages++;
    for (const tx of transactions) {
    const txid = tx.transaction_id || tx.txID || "";
    if (tx.type !== "Transfer" || !/^[0-9a-f]{64}$/i.test(txid) || !tx.from || tx.to !== wallet) continue;
    // Never settle from a transfer unless TronGrid explicitly identifies the exact USDT contract and 6 decimals.
    if (tx.token_info?.address !== TOKEN || tx.token_info?.decimals !== 6) continue;
    let value: bigint; try { value = BigInt(tx.value || "0"); } catch { continue; }
    const blockTime = Number(tx.block_timestamp || 0);
    const invoice = pending.find((item) => micros(item.usdt_amount) === value && blockTime >= Date.parse(item.created_at) && blockTime <= Date.parse(item.expires_at));
    if (!invoice) continue;
    const rpc = await fetch(url + "/rest/v1/rpc/nexora_settle_tron_invoice", { method: "POST", headers, body: JSON.stringify({
      p_invoice_id: invoice.id, p_txid: txid, p_sender_address: tx.from || "", p_block_timestamp_ms: blockTime, p_confirmed_amount: invoice.usdt_amount
    }), cache: "no-store", signal: AbortSignal.timeout(12000) });
    if (rpc.ok) { const result = await rpc.json(); if (result?.settled && !result?.duplicate) settled++; }
    }
    const nextFingerprint = chain.meta?.fingerprint || "";
    if (!nextFingerprint || nextFingerprint === fingerprint || transactions.length === 0) break;
    fingerprint = nextFingerprint;
  }
  // Expire only invoices actually included in this scan, and allow a 15-minute indexing grace period.\n  // This avoids expiring a valid payment before the confirmed-transfer feed has exposed it.\n  const scannedInvoiceIds = pending.map((item) => item.id);\n  let expired = 0;\n  if (scannedInvoiceIds.length) {\n    const cutoff = new Date(Date.now() - 15 * 60 * 1000).toISOString();\n    const expireRes = await fetch(url + "/rest/v1/payment_invoices?id=in.(" + scannedInvoiceIds.join(",") + ")&status=eq.pending&expires_at=lte." + encodeURIComponent(cutoff), {\n      method: "PATCH", headers: { ...headers, Prefer: "return=representation" }, body: JSON.stringify({ status: "expired" }), cache: "no-store", signal: AbortSignal.timeout(12000)\n    });\n    if (!expireRes.ok) return Response.json({ error: "تم فحص الشبكة لكن تعذر تحديث الفواتير المنتهية." }, { status: 502 });\n    const expiredRows = await expireRes.json().catch(() => []);\n    expired = Array.isArray(expiredRows) ? expiredRows.length : 0;\n  }\n  return Response.json({ scanned, settled, expired, pages });
}
