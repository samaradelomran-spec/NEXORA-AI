import { checkDailyGenerationLimit } from "../../../../lib/server/generation-jobs";
import { ensureCreditBalance, chargeCredits, refundCredits, CREDIT_COSTS } from "../../../../lib/server/credits";

import { randomUUID } from "node:crypto";

export const maxDuration = 60;

async function getUser(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!token || !url || !anon) return null;
  const response = await fetch(url + "/auth/v1/user", { headers: { apikey: anon, Authorization: "Bearer " + token }, cache: "no-store", signal: AbortSignal.timeout(12000) });
  if (!response.ok) return null;
  return { user: await response.json() as { id: string; email?: string }, token, url, anon };
}

function falModel() {
  const model = process.env.FAL_VIDEO_MODEL || "";
  if (!model || model.includes("..") || !/^[a-zA-Z0-9._/-]+$/.test(model)) return null;
  return model.replace(/^\/+|\/+$/g, "");
}

function runwayModel() {
  const model = process.env.RUNWAY_VIDEO_MODEL || "";
  return /^[a-zA-Z0-9._-]+$/.test(model) ? model : null;
}

async function restJob(url: string, token: string, anon: string, path: string, init: RequestInit) {
  return fetch(url + "/rest/v1/generation_jobs" + path, {
    ...init,
    headers: { apikey: anon, Authorization: "Bearer " + token, "Content-Type": "application/json", ...(init.headers || {}) },
    cache: "no-store", signal: AbortSignal.timeout(12000)
  });
}

const VIDEO_BUCKET = "nexora-files";
const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

function trustedVideoUrl(value: string) {
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:") return false;
    return ["fal.media", "cdn.runwayml.com", "storage.googleapis.com", "lumalabs.ai", "cdn.lumalabs.ai", "klingai.com", "v3.klingai.com", "api-singapore.klingai.com"]
      .some((host) => parsed.hostname === host || parsed.hostname.endsWith("." + host));
  } catch { return false; }
}

async function persistVideo(auth: { url: string; user: { id: string } }, jobId: string, videoUrl: string, videoData: string) {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) throw new Error("تخزين الفيديو غير مهيأ على الخادم.");
  let bytes: Buffer;
  let declaredType = "";
  if (videoData) {
    bytes = Buffer.from(videoData, "base64");
  } else {
    if (!trustedVideoUrl(videoUrl)) throw new Error("رابط الفيديو الناتج غير موثوق أو غير مدعوم.");
    const response = await fetch(videoUrl, { cache: "no-store", signal: AbortSignal.timeout(55000) });
    if (!response.ok) throw new Error("تعذر تنزيل الفيديو النهائي من المزود.");
    declaredType = (response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    const declared = Number(response.headers.get("content-length") || 0);
    if (declared > MAX_VIDEO_BYTES) throw new Error("حجم الفيديو يتجاوز حد التخزين الحالي (100 MB).");
    const data = await response.arrayBuffer();
    if (data.byteLength === 0 || data.byteLength > MAX_VIDEO_BYTES) throw new Error("حجم الفيديو الناتج فارغ أو يتجاوز 100 MB.");
    bytes = Buffer.from(data);
  }
  if (bytes.length === 0 || bytes.length > MAX_VIDEO_BYTES) throw new Error("حجم ملف الفيديو غير صالح أو يتجاوز 100 MB.");

  // Validate the actual container instead of labelling every provider output as MP4.
  const isMp4 = bytes.length >= 12 && bytes.toString("ascii", 4, 8) === "ftyp";
  const isWebm = bytes.length >= 4 && bytes.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
  const contentType = isMp4 ? "video/mp4" : isWebm ? "video/webm" : "";
  if (!contentType || (declaredType && declaredType !== contentType && declaredType !== "application/octet-stream")) {
    throw new Error("صيغة الفيديو الناتج غير معروفة أو لا تطابق بيانات المزود؛ لم نحفظ الملف بصيغة خاطئة.");
  }
  const extension = isMp4 ? "mp4" : "webm";
  const path = auth.user.id + "/videos/" + jobId + "." + extension;
  const upload = await fetch(auth.url + "/storage/v1/object/" + VIDEO_BUCKET + "/" + path.split("/").map(encodeURIComponent).join("/"), {
    method: "POST",
    headers: { apikey: serviceKey, Authorization: "Bearer " + serviceKey, "Content-Type": contentType, "x-upsert": "true" },
    body: new Uint8Array(bytes),
    cache: "no-store",
    signal: AbortSignal.timeout(55000)
  });
  if (!upload.ok) throw new Error("تعذر حفظ الفيديو في مساحة NEXORA السحابية.");
  return path;
}

async function signedVideoUrl(auth: { url: string }, path: string) {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) return null;
  const response = await fetch(auth.url + "/storage/v1/object/sign/" + VIDEO_BUCKET + "/" + path.split("/").map(encodeURIComponent).join("/"), {
    method: "POST",
    headers: { apikey: serviceKey, Authorization: "Bearer " + serviceKey, "Content-Type": "application/json" },
    body: JSON.stringify({ expiresIn: 3600 }),
    cache: "no-store",
    signal: AbortSignal.timeout(12000)
  });
  if (!response.ok) return null;
  const result = await response.json() as { signedURL?: string };
  if (!result.signedURL) return null;
  const signedPath = result.signedURL.startsWith("/") ? result.signedURL : "/" + result.signedURL;
  return auth.url.replace(/\/$/, "") + "/storage/v1" + (signedPath.startsWith("/object/") ? signedPath : "/object/" + signedPath);
}

export async function POST(request: Request) {
  const auth = await getUser(request);
  if (!auth) return Response.json({ error: "سجّل الدخول أولاً لإنشاء الفيديو." }, { status: 401 });
  let provider = "fal";
  let creditAmount = 0;
  let jobId = "";
  let requestId = "";
  let model = "";
  let resolution = "model-default";
  let creditsCharged = false;
  let providerAccepted = false;

  try {
    const body = await request.json() as { prompt?: string; resolution?: string; provider?: string; duration?: number; realismBoost?: boolean };
    let prompt = body.prompt?.trim();
    if (!prompt || prompt.length > 12000) return Response.json({ error: "اكتب وصفاً للفيديو لا يتجاوز 12000 حرف." }, { status: 400 });
    provider = body.provider === "kling" ? "kling" : body.provider === "runway" ? "runway" : body.provider === "luma" ? "luma" : body.provider === "google" ? "google" : "fal";
    if (provider === "runway" && prompt.length > 1000) return Response.json({ error: "محرك Runway يقبل وصفاً حتى 1000 حرف في هذا المسار. اختصر الوصف أو اختر محركاً آخر." }, { status: 400 });
    const requestedDuration = Number(body.duration);
    const duration = provider === "kling" && Number.isInteger(requestedDuration) && requestedDuration >= 3 && requestedDuration <= 30 ? requestedDuration : [5, 10, 15].includes(requestedDuration) ? requestedDuration : 5;
    const usage = await checkDailyGenerationLimit({ url: auth.url, anon: auth.anon, token: auth.token, ownerId: auth.user.id, serviceType: "video" });
    if (!usage.allowed) return Response.json({ error: usage.reason === "limit" ? "وصلت إلى حدك اليومي (" + usage.limit + " عملية). جرّب غداً أو انتقل إلى Pro." : "تعذر التحقق من حد الاستخدام. حاول بعد قليل." }, { status: usage.reason === "limit" ? 429 : 503 });
    creditAmount = CREDIT_COSTS.video;
    const creditCheck = await ensureCreditBalance({ url: auth.url, ownerId: auth.user.id, email: auth.user.email, amount: creditAmount });
    if (!creditCheck.ok) return Response.json({ error: creditCheck.error }, { status: creditCheck.status });
    if (body.realismBoost && usage.plan !== "pro") return Response.json({ error: "تحسين الواقعية السينمائية متاح لخطة Pro." }, { status: 403 });
    if (body.realismBoost) prompt += "\n\nCinematic realism enhancement: photorealistic materials and lighting, physically plausible motion, natural lens behavior, nuanced textures, coherent shadows and reflections, realistic depth of field, subtle filmic color grading. Preserve the scene, characters, action and composition requested by the user; avoid plastic skin, oversharpening and synthetic artifacts.";
    jobId = randomUUID();
    const reserveVideoCredits = async () => {
      const charge = await chargeCredits({
        url: auth.url, ownerId: auth.user.id, email: auth.user.email,
        amount: creditAmount, description: "إنشاء فيديو", idempotencyKey: jobId,
        metadata: { provider, model, resolution, jobId }
      });
      if (!charge.ok) return Response.json({ error: charge.error }, { status: charge.status });
      creditsCharged = true;
      const saved = await restJob(auth.url, auth.token, auth.anon, "", {
        method: "POST", headers: { Prefer: "return=minimal" },
        body: JSON.stringify({
          id: jobId, owner_id: auth.user.id, service_type: "video", prompt,
          status: "submitting",
          result: { provider, model, resolution, credit_amount: creditAmount, credit_charge_id: jobId }
        })
      });
      if (!saved.ok) {
        const refund = await refundCredits({
          url: auth.url, ownerId: auth.user.id, email: auth.user.email,
          amount: creditAmount, description: "إعادة نقاط تعذر تسجيل طلب الفيديو",
          idempotencyKey: jobId, metadata: { provider, model, resolution, jobId }
        });
        creditsCharged = false;
        return Response.json({ error: refund.ok ? "تعذر تسجيل مهمة الفيديو قبل إرسالها، وأُعيدت نقاطك." : "تعذر تسجيل المهمة وإعادة النقاط تلقائياً. تواصل مع الدعم." }, { status: 503 });
      }
      return null;
    };
    const refundRejectedVideo = async () => {
      if (!creditsCharged) return true;
      const refund = await refundCredits({
        url: auth.url, ownerId: auth.user.id, email: auth.user.email,
        amount: creditAmount, description: "إعادة نقاط طلب فيديو رفضه المزود",
        idempotencyKey: jobId, metadata: { provider, model, resolution, jobId }
      });
      if (!refund.ok) return false;
      await restJob(auth.url, auth.token, auth.anon, "?id=eq." + jobId + "&owner_id=eq." + auth.user.id, {
        method: "PATCH", headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ status: "failed", result: { provider, model, resolution, provider_error: "رفض مزود الفيديو الطلب.", credit_amount: creditAmount, credit_charge_id: jobId, credit_refunded: true } })
      });
      creditsCharged = false;
      return true;
    };

    if (provider === "kling") {
      const key = process.env.KLING_API_KEY;
      if (!key) return Response.json({ error: "Kling AI يحتاج KLING_API_KEY في إعدادات الخادم." }, { status: 503 });
      model = "kling-4.0";
      if (body.resolution === "2K") return Response.json({ error: "Kling 4.0 عبر هذا المسار يدعم 720p و1080p و4K، وليس 2K مستقلاً. اختر إحدى الدقات المدعومة." }, { status: 400 });
      const klingResolution = body.resolution === "4K" ? "4k" : body.resolution === "1080p" ? "1080p" : "720p";
      resolution = klingResolution === "4k" ? "4K" : klingResolution;
      const reserveError = await reserveVideoCredits();
      if (reserveError) return reserveError;
      const submitted = await fetch("https://api-singapore.klingai.com/text-to-video/kling-4.0", {
        method: "POST",
        headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, settings: { duration, resolution: klingResolution, aspect_ratio: "16:9" } }),
        cache: "no-store",
        signal: AbortSignal.timeout(50000)
      });
      const data = await submitted.json();
      if (!submitted.ok || !data.data?.id) {
        const refunded = await refundRejectedVideo();
        if (!refunded) return Response.json({ error: "رفض مزود الفيديو الطلب وتعذرت إعادة النقاط تلقائياً. تواصل مع الدعم." }, { status: 503 });
        return Response.json({ error: "تعذر إرسال الفيديو إلى Kling. تحقق من المفتاح والرصيد وصلاحية Kling 4.0. أُعيدت نقاطك." }, { status: 502 });
      }
      requestId = String(data.data.id);
    } else if (provider === "runway") {
      const key = process.env.RUNWAY_API_KEY;
      model = runwayModel() || "";
      if (!key || !model) return Response.json({ error: "Runway يحتاج RUNWAY_API_KEY ونموذج RUNWAY_VIDEO_MODEL في إعدادات الخادم." }, { status: 503 });
      if (body.resolution === "2K") return Response.json({ error: "تكامل Runway الحالي لا يوفّر خيار 2K مستقلاً. اختر 1080p أو 4K مع Seedance 2.5." }, { status: 400 });
      if ((body.resolution === "4K" || body.resolution === "1080p") && model !== "seedance2_5") return Response.json({ error: "دقتا 1080p و4K في تكامل NEXORA الحالي تتطلبان نموذج Seedance 2.5. اختره أو استخدم محركاً آخر." }, { status: 400 });
      resolution = body.resolution === "4K" ? "4K" : body.resolution === "1080p" ? "1080p" : "720p";
      const runwayRatio = resolution === "4K" ? "3840:2160" : resolution === "1080p" ? "1920:1080" : "1280:720";
      const reserveError = await reserveVideoCredits();
      if (reserveError) return reserveError;
      const submitted = await fetch("https://api.dev.runwayml.com/v1/text_to_video", {
        method: "POST",
        headers: { Authorization: "Bearer " + key, "Content-Type": "application/json", "X-Runway-Version": "2024-11-06" },
        body: JSON.stringify({ model, promptText: prompt, ratio: runwayRatio, duration }),
        cache: "no-store",
        signal: AbortSignal.timeout(50000)
      });
      const data = await submitted.json();
      if (!submitted.ok || !data.id) {
        const refunded = await refundRejectedVideo();
        if (!refunded) return Response.json({ error: "رفض مزود الفيديو الطلب وتعذرت إعادة النقاط تلقائياً. تواصل مع الدعم." }, { status: 503 });
        return Response.json({ error: "تعذر إرسال الفيديو إلى Runway. تحقق من المفتاح والنموذج والرصيد. أُعيدت نقاطك." }, { status: 502 });
      }
      requestId = data.id;
    } else if (provider === "luma") {
      const key = process.env.LUMA_API_KEY;
      model = process.env.LUMA_VIDEO_MODEL || "";
      if (!key || !model.trim()) return Response.json({ error: "Luma يحتاج LUMA_API_KEY ونموذج ray-2 أو ray-flash-2." }, { status: 503 });
      if (body.resolution === "2K" || body.resolution === "4K") return Response.json({ error: "محرك Luma عبر هذا التكامل يوفّر حتى 1080p فقط. اختر 1080p أو محركاً آخر يدعم 4K." }, { status: 400 });
      resolution = "1080p";
      const reserveError = await reserveVideoCredits();
      if (reserveError) return reserveError;
      const submitted = await fetch("https://api.lumalabs.ai/dream-machine/v1/generations/video", {
        method: "POST",
        headers: { Authorization: "Bearer " + key, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ generation_type: "video", prompt, model, aspect_ratio: "16:9", resolution: "1080p", duration: "5s" }),
        cache: "no-store",
        signal: AbortSignal.timeout(50000)
      });
      const data = await submitted.json();
      if (!submitted.ok || !data.id) {
        const refunded = await refundRejectedVideo();
        if (!refunded) return Response.json({ error: "رفض مزود الفيديو الطلب وتعذرت إعادة النقاط تلقائياً. تواصل مع الدعم." }, { status: 503 });
        return Response.json({ error: "تعذر إرسال الفيديو إلى Luma. تحقق من المفتاح والنموذج والرصيد. أُعيدت نقاطك." }, { status: 502 });
      }
      model = data.version || model;
      requestId = data.id;
    } else if (provider === "google") {
      const key = process.env.GOOGLE_AI_API_KEY || process.env.GEMINI_API_KEY;
      model = process.env.GEMINI_VIDEO_MODEL || "";
      if (!key || !model.trim()) return Response.json({ error: "Gemini Omni Video يحتاج GOOGLE_AI_API_KEY في إعدادات الخادم." }, { status: 503 });
      const googleResolution = body.resolution === "4K" ? "4k" : body.resolution === "1080p" ? "1080p" : body.resolution === "720p" ? "720p" : "";
      if (!googleResolution) return Response.json({ error: "Gemini Omni لا يوفّر 2K أصلياً. اختر 720p أو 1080p أو 4K." }, { status: 400 });
      resolution = googleResolution === "4k" ? "4K" : googleResolution;
      const reserveError = await reserveVideoCredits();
      if (reserveError) return reserveError;
      const submitted = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
        method: "POST",
        headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
        body: JSON.stringify({ model, input: prompt, response_format: { type: "video", aspect_ratio: "16:9", resolution: googleResolution } }),
        cache: "no-store",
        signal: AbortSignal.timeout(50000)
      });
      const data = await submitted.json();
      if (!submitted.ok || !data.id) {
        const refunded = await refundRejectedVideo();
        if (!refunded) return Response.json({ error: "رفض مزود الفيديو الطلب وتعذرت إعادة النقاط تلقائياً. تواصل مع الدعم." }, { status: 503 });
        return Response.json({ error: "تعذر إرسال الفيديو إلى Gemini Omni. تحقق من المفتاح وإتاحة النموذج المدفوعة. أُعيدت نقاطك." }, { status: 502 });
      }
      requestId = data.id;
    } else {
      const key = process.env.FAL_KEY;
      const falEndpoint = falModel();
      if (!key || !falEndpoint) return Response.json({ error: "fal يحتاج FAL_KEY وFAL_VIDEO_MODEL في إعدادات الخادم." }, { status: 503 });
      model = falEndpoint;
      resolution = ["1080p", "2K", "4K"].includes(body.resolution || "") ? body.resolution! : "2K";
      if (resolution === "4K" && process.env.FAL_VIDEO_SUPPORTS_4K !== "true") return Response.json({ error: "لم يتم تأكيد دعم نقطة نهاية fal المختارة لدقة 4K. استخدم Kling أو Gemini أو Runway Seedance 2.5، أو فعّل FAL_VIDEO_SUPPORTS_4K بعد التحقق من وثائق نموذجك." }, { status: 400 });
      const resolutionField = process.env.FAL_VIDEO_RESOLUTION_FIELD || "resolution";
      const durationField = process.env.FAL_VIDEO_DURATION_FIELD || "duration";
      let defaultParams: Record<string, unknown> = {};
      try { defaultParams = JSON.parse(process.env.FAL_VIDEO_DEFAULT_PARAMS || "{}"); } catch { return Response.json({ error: "FAL_VIDEO_DEFAULT_PARAMS يجب أن يكون JSON صالحاً." }, { status: 500 }); }
      if (!defaultParams || Array.isArray(defaultParams) || typeof defaultParams !== "object") return Response.json({ error: "FAL_VIDEO_DEFAULT_PARAMS يجب أن يكون كائناً JSON." }, { status: 500 });
      if (!/^[a-zA-Z0-9_]+$/.test(resolutionField) || !/^[a-zA-Z0-9_]+$/.test(durationField)) return Response.json({ error: "أسماء حقول الدقة والمدة في إعدادات fal غير صالحة." }, { status: 500 });
      const reserveError = await reserveVideoCredits();
      if (reserveError) return reserveError;
      const submitted = await fetch("https://queue.fal.run/" + model, {
        method: "POST",
        headers: { Authorization: "Key " + key, "Content-Type": "application/json" },
        body: JSON.stringify({ ...defaultParams, prompt, [resolutionField]: resolution, [durationField]: duration }),
        cache: "no-store",
        signal: AbortSignal.timeout(50000)
      });
      const data = await submitted.json();
      if (!submitted.ok || !data.request_id) {
        const refunded = await refundRejectedVideo();
        if (!refunded) return Response.json({ error: "رفض مزود الفيديو الطلب وتعذرت إعادة النقاط تلقائياً. تواصل مع الدعم." }, { status: 503 });
        return Response.json({ error: "تعذر إرسال مهمة الفيديو إلى fal. تحقق من نقطة النهاية ومفتاح الحساب. أُعيدت نقاطك." }, { status: 502 });
      }
      requestId = data.request_id;
    }

    providerAccepted = Boolean(requestId);
    const saved = await restJob(auth.url, auth.token, auth.anon, "?id=eq." + jobId + "&owner_id=eq." + auth.user.id, {
      method: "PATCH", headers: { Prefer: "return=minimal" },
      body: JSON.stringify({
        status: "queued",
        result: { provider, model, request_id: requestId, resolution, credit_amount: creditAmount, credit_charge_id: jobId }
      })
    });
    if (!saved.ok) return Response.json({ error: "قَبِل مزود الفيديو المهمة وتعذر تحديث سجلها. لم تُعد النقاط لأن المهمة قد تعمل بالفعل. معرّف الطلب: " + requestId }, { status: 500 });
    return Response.json({ jobId, requestId, provider, status: "IN_QUEUE", resolution });
  } catch {
    if (creditsCharged && !providerAccepted) {
      const refund = await refundCredits({
        url: auth.url, ownerId: auth.user.id, email: auth.user.email,
        amount: creditAmount, description: "إعادة نقاط مهمة فيديو تعذر إرسالها",
        idempotencyKey: jobId, metadata: { provider, model, resolution, jobId }
      }).catch(() => ({ ok: false as const, error: "تعذر تأكيد استرداد النقاط." }));
      await restJob(auth.url, auth.token, auth.anon, "?id=eq." + jobId + "&owner_id=eq." + auth.user.id, {
        method: "PATCH", headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ status: "failed", result: { provider, model, resolution, provider_error: "تعذر إكمال إرسال المهمة.", credit_amount: creditAmount, credit_charge_id: jobId, credit_refunded: refund.ok } })
      }).catch(() => undefined);
      return Response.json({
        error: refund.ok
          ? "تعذر إرسال مهمة الفيديو بسبب خطأ اتصال، وأُعيدت نقاطك."
          : "تعذر إرسال مهمة الفيديو أو تأكيد استرداد النقاط. تواصل مع الدعم."
      }, { status: refund.ok ? 502 : 503 });
    }
    return Response.json({ error: providerAccepted ? "قبل مزود الفيديو المهمة، لكن تعذر حفظ حالتها. لم نكرر الخصم؛ تحقق من النشاط لاحقاً." : "حدث خطأ أثناء إرسال مهمة الفيديو." }, { status: 500 });
  }
}

export async function GET(request: Request) {
  const auth = await getUser(request);
  if (!auth) return Response.json({ error: "انتهت جلسة الدخول. سجّل الدخول مجدداً." }, { status: 401 });
  const jobId = new URL(request.url).searchParams.get("jobId");
  if (!jobId || !/^[0-9a-f-]{36}$/i.test(jobId)) return Response.json({ error: "معرّف المهمة غير صالح." }, { status: 400 });

  try {
    const lookup = await restJob(auth.url, auth.token, auth.anon,
      "?id=eq." + jobId + "&owner_id=eq." + auth.user.id + "&select=id,status,result,prompt&limit=1", { method: "GET" });
    if (!lookup.ok) return Response.json({ error: "تعذر قراءة سجل المهمة." }, { status: 502 });
    const rows = await lookup.json();
    const job = rows?.[0];
    if (!job) return Response.json({ error: "المهمة غير موجودة في حسابك." }, { status: 404 });
    if (job.status === "completed") {
      const storedPath = job.result?.video_storage_path;
      const storedUrl = storedPath ? await signedVideoUrl(auth, storedPath) : null;
      return Response.json({ status: "COMPLETED", videoUrl: storedUrl, videoUri: job.result?.video_uri || null, provider: job.result?.provider, stored: Boolean(storedPath && storedUrl) });
    }
    if (job.status === "failed") return Response.json({ status: "FAILED", error: job.result?.provider_error || "فشل إنشاء الفيديو." });
    if (job.status === "submitting") return Response.json({ status: "SUBMITTING", message: "يتم التحقق من إرسال المهمة. لا تعاود إرسال الطلب حتى لا تُخصم نقاط مرتين." });
    const requestId = job.result?.request_id;
    const provider = job.result?.provider;
    const model = job.result?.model;
    if (!requestId || !["fal", "runway", "luma", "google", "kling"].includes(provider)) return Response.json({ error: "بيانات مهمة الفيديو غير مكتملة." }, { status: 409 });

    let status = "";
    let videoUrl = "";
    let providerError = "";
    let videoUri = "";
    let videoData = "";
    if (provider === "kling") {
      const key = process.env.KLING_API_KEY;
      if (!key || model !== "kling-4.0") return Response.json({ error: "إعداد Kling غير مكتمل أو تغيّر." }, { status: 503 });
      const taskResponse = await fetch("https://api-singapore.klingai.com/tasks?task_ids=" + encodeURIComponent(requestId), {
        headers: { Authorization: "Bearer " + key }, cache: "no-store", signal: AbortSignal.timeout(30000)
      });
      const taskPayload = await taskResponse.json();
      const task = taskPayload.data?.find((item: any) => String(item.id) === String(requestId)) || taskPayload.data?.[0];
      if (!taskResponse.ok || !task) return Response.json({ error: "تعذر فحص حالة المهمة لدى Kling." }, { status: 502 });
      const state = String(task.status || "submitted").toLowerCase();
      status = state === "succeeded" ? "COMPLETED" : state === "failed" ? "FAILED" : "IN_PROGRESS";
      const output = (task.outputs || []).find((item: any) => item.type === "video");
      videoUrl = output?.url || "";
      if (status === "FAILED") providerError = task.message || "فشل إنشاء الفيديو لدى Kling.";
    } else if (provider === "runway") {
      const key = process.env.RUNWAY_API_KEY;
      if (!key || model !== runwayModel()) return Response.json({ error: "إعداد Runway تغيّر أو غير مكتمل." }, { status: 503 });
      const taskResponse = await fetch("https://api.dev.runwayml.com/v1/tasks/" + encodeURIComponent(requestId), {
        headers: { Authorization: "Bearer " + key, "X-Runway-Version": "2024-11-06" }, cache: "no-store", signal: AbortSignal.timeout(30000)
      });
      const task = await taskResponse.json();
      if (!taskResponse.ok) return Response.json({ error: "تعذر فحص حالة المهمة لدى Runway." }, { status: 502 });
      status = task.status || "PENDING";
      if (status === "SUCCEEDED") {
        const output = Array.isArray(task.output) ? task.output[0] : task.output;
        videoUrl = typeof output === "string" ? output : output?.url || "";
      }
      if (status === "FAILED") providerError = task.failure || task.failureCode || "فشل إنشاء الفيديو لدى Runway.";
    } else if (provider === "luma") {
      const key = process.env.LUMA_API_KEY;
      if (!key) return Response.json({ error: "إعداد Luma غير مكتمل." }, { status: 503 });
      const generationResponse = await fetch("https://api.lumalabs.ai/dream-machine/v1/generations/" + encodeURIComponent(requestId), {
        headers: { Authorization: "Bearer " + key, Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(30000)
      });
      const generation = await generationResponse.json();
      if (!generationResponse.ok) return Response.json({ error: "تعذر فحص حالة الفيديو لدى Luma." }, { status: 502 });
      const state = String(generation.state || "").toLowerCase();
      status = state === "completed" ? "COMPLETED" : state === "failed" ? "FAILED" : "IN_PROGRESS";
      videoUrl = generation.assets?.video || "";
      if (status === "FAILED") providerError = generation.failure_reason || "فشل إنشاء الفيديو لدى Luma.";
    } else if (provider === "google") {
      const key = process.env.GOOGLE_AI_API_KEY || process.env.GEMINI_API_KEY;
      if (!key) return Response.json({ error: "إعداد Gemini Omni غير مكتمل." }, { status: 503 });
      const interactionResponse = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions/" + encodeURIComponent(requestId), {
        headers: { "x-goog-api-key": key }, cache: "no-store", signal: AbortSignal.timeout(30000)
      });
      const interaction = await interactionResponse.json();
      if (!interactionResponse.ok) return Response.json({ error: "تعذر فحص حالة الفيديو لدى Gemini Omni." }, { status: 502 });
      const interactionStatus = String(interaction.status || "in_progress").toLowerCase();
      status = interactionStatus === "completed" ? "COMPLETED" : interactionStatus === "failed" ? "FAILED" : "IN_PROGRESS";
      const outputVideo = interaction.output_video || (interaction.steps || []).flatMap((step: any) => step.content || []).find((part: any) => part.type === "video");
      videoUri = outputVideo?.uri || "";
      videoData = typeof outputVideo?.data === "string" ? outputVideo.data : "";
      if (status === "COMPLETED" && videoUri && !videoData) {
        try {
          const parsedUri = new URL(videoUri);
          const fileMatch = parsedUri.pathname.match(/\/files\/([^/:]+)/);
          if (parsedUri.protocol !== "https:" || parsedUri.hostname !== "generativelanguage.googleapis.com" || !fileMatch) {
            providerError = "عاد Gemini برابط ملف فيديو غير صالح.";
            status = "FAILED";
          } else {
            const fileInfoResponse = await fetch("https://generativelanguage.googleapis.com/v1beta/files/" + encodeURIComponent(fileMatch[1]), {
              headers: { "x-goog-api-key": key }, cache: "no-store"
            });
            const fileInfo = await fileInfoResponse.json();
            if (!fileInfoResponse.ok) {
              providerError = "تعذر التحقق من ملف الفيديو لدى Gemini.";
              status = "IN_PROGRESS";
            } else if (fileInfo.state === "FAILED") {
              providerError = fileInfo.error?.message || "فشل تجهيز ملف الفيديو لدى Gemini.";
              status = "FAILED";
            } else if (fileInfo.state !== "ACTIVE") {
              status = "IN_PROGRESS";
            } else {
              const downloadResponse = await fetch(parsedUri.toString(), {
                headers: { "x-goog-api-key": key }, cache: "no-store", signal: AbortSignal.timeout(50000)
              });
              if (!downloadResponse.ok) {
                providerError = "ملف الفيديو لم يصبح جاهزاً للتنزيل بعد.";
                status = "IN_PROGRESS";
              } else {
                videoData = Buffer.from(await downloadResponse.arrayBuffer()).toString("base64");
              }
            }
          }
        } catch {
          providerError = "تعذر تنزيل ملف الفيديو من Gemini.";
          status = "IN_PROGRESS";
        }
      }
      if (status === "FAILED") providerError = providerError || interaction.error?.message || "فشل إنشاء الفيديو لدى Gemini Omni.";
    } else {
      const key = process.env.FAL_KEY;
      if (!key || model !== falModel()) return Response.json({ error: "إعداد fal تغيّر أو غير مكتمل." }, { status: 503 });
      const statusResponse = await fetch("https://queue.fal.run/" + model + "/requests/" + requestId + "/status", {
        headers: { Authorization: "Key " + key }, cache: "no-store", signal: AbortSignal.timeout(30000)
      });
      const state = await statusResponse.json();
      if (!statusResponse.ok) return Response.json({ error: "تعذر فحص حالة الفيديو لدى fal." }, { status: 502 });
      status = state.status || "IN_QUEUE";
      if (status === "FAILED") providerError = state.error || "فشل إنشاء الفيديو لدى fal.";
      if (status === "COMPLETED") {
        const resultResponse = await fetch("https://queue.fal.run/" + model + "/requests/" + requestId, {
          headers: { Authorization: "Key " + key }, cache: "no-store"
        });
        const result = await resultResponse.json();
        videoUrl = result.video?.url || result.video_url || result.output?.video?.url || result.url || "";
      }
    }

    const finished = status === "SUCCEEDED" || status === "COMPLETED" || status === "FAILED" || status === "CANCELED" || status === "CANCELLED";
    if (!finished) return Response.json({ status, queuePosition: null });
    let videoStoragePath: string | null = null;
    let persistenceError = "";
    if (videoUrl || videoData) {
      try {
        videoStoragePath = await persistVideo(auth, jobId, videoUrl, videoData);
      } catch (error) {
        persistenceError = error instanceof Error ? error.message : "تعذر حفظ الفيديو الناتج.";
      }
    }
    const nextStatus = videoStoragePath ? "completed" : "failed";
    const nextResult = { ...job.result, ...(videoUri ? { video_uri: videoUri } : {}), video_url: null, video_storage_path: videoStoragePath, provider_error: videoStoragePath ? null : persistenceError || providerError || "لم يرجع المزود ملف فيديو صالحاً أو تعذر حفظه." };
    if (nextStatus === "failed" && Number(job.result?.credit_amount) > 0 && !job.result?.credit_refunded) {
      const refund = await refundCredits({ url: auth.url, ownerId: auth.user.id, email: auth.user.email, amount: Number(job.result.credit_amount), description: "إعادة نقاط فيديو فشل إنشاؤه", idempotencyKey: jobId, metadata: { provider, jobId } });
      if (!refund.ok) return Response.json({ error: refund.error }, { status: refund.status });
      nextResult.credit_refunded = true;
    }
    const savedResult = await restJob(auth.url, auth.token, auth.anon, "?id=eq." + jobId + "&owner_id=eq." + auth.user.id, {
      method: "PATCH", headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ status: nextStatus, result: nextResult, updated_at: new Date().toISOString() })
    });
    if (!savedResult.ok) return Response.json({ error: "اكتملت معالجة الفيديو لكن تعذر حفظ النتيجة في سجل المهمة. أعد المحاولة بعد قليل." }, { status: 502 });
    if (!videoStoragePath) return Response.json({ status: "FAILED", error: nextResult.provider_error });
    const signedUrl = await signedVideoUrl(auth, videoStoragePath);
    if (!signedUrl) return Response.json({ status: "COMPLETED", stored: true, message: "تم حفظ الفيديو، تعذر إنشاء رابط مؤقت الآن. أعد تحميل النتيجة." });
    return Response.json({ status: "COMPLETED", videoUrl: signedUrl, stored: true, provider });
  } catch {
    return Response.json({ error: "حدث خطأ أثناء استرجاع نتيجة الفيديو." }, { status: 500 });
  }
}
