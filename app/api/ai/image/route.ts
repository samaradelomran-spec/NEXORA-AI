import { checkDailyGenerationLimit } from "../../../../lib/server/generation-jobs";
import { ensureCreditBalance, chargeCredits, refundCredits, CREDIT_COSTS } from "../../../../lib/server/credits";

import { createHash, randomUUID } from "node:crypto";

export const maxDuration = 120;

async function authenticatedUser(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!token || !url || !anon) return null;
  const response = await fetch(url + "/auth/v1/user", {
    headers: { apikey: anon, Authorization: "Bearer " + token }, cache: "no-store", signal: AbortSignal.timeout(12000)
  });
  if (!response.ok) return null;
  return { user: await response.json() as { id: string; email?: string }, token, url, anon };
}

async function recordJob(url: string, token: string, anon: string, ownerId: string, prompt: string, provider: string, model: string, resolution: string) {
  try {
    await fetch(url + "/rest/v1/generation_jobs", {
      method: "POST",
      headers: { apikey: anon, Authorization: "Bearer " + token, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({ owner_id: ownerId, service_type: "image", prompt, status: "completed", result: { provider, model, resolution } }),
      cache: "no-store", signal: AbortSignal.timeout(12000)
    });
  } catch { /* Return the image even if optional history logging is unavailable. */ }
}

function readImageDimensions(base64: string): { width: number; height: number } | null {
  try {
    const bytes = Buffer.from(base64, "base64");
    if (bytes.length >= 24 && bytes.toString("hex", 0, 8) === "89504e470d0a1a0a") {
      const width = bytes.readUInt32BE(16);
      const height = bytes.readUInt32BE(20);
      return width > 0 && height > 0 ? { width, height } : null;
    }

    // JPEG: walk marker segments and read dimensions from a Start Of Frame marker.
    if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
    const frameMarkers = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);
    let offset = 2;
    while (offset + 3 < bytes.length) {
      if (bytes[offset] !== 0xff) { offset++; continue; }
      while (offset < bytes.length && bytes[offset] === 0xff) offset++;
      if (offset >= bytes.length) break;
      const marker = bytes[offset++];
      if (marker === 0xd9 || marker === 0xda) break;
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
      if (offset + 2 > bytes.length) break;
      const segmentLength = bytes.readUInt16BE(offset);
      if (segmentLength < 2 || offset + segmentLength > bytes.length) break;
      if (frameMarkers.has(marker) && segmentLength >= 7) {
        const height = bytes.readUInt16BE(offset + 3);
        const width = bytes.readUInt16BE(offset + 5);
        return width > 0 && height > 0 ? { width, height } : null;
      }
      offset += segmentLength;
    }
    return null;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  let reservation: { url: string; ownerId: string; email?: string; amount: number; idempotencyKey: string; metadata: Record<string, unknown> } | null = null;
  let generationSucceeded = false;
  try {
    const auth = await authenticatedUser(request);
    if (!auth) return Response.json({ error: "سجّل الدخول أولاً لإنشاء الصور." }, { status: 401 });
    const body = await request.json() as { prompt?: string; resolution?: string; provider?: string; realismBoost?: boolean };
    let prompt = body.prompt?.trim();
    if (!prompt || prompt.length > 12000) return Response.json({ error: "اكتب وصفاً للصورة لا يتجاوز 12000 حرف." }, { status: 400 });
    const resolution = ["1080p", "2K", "4K"].includes(body.resolution || "") ? body.resolution! : "2K";
    const provider = (["google", "openai", "stability", "fal", "replicate"].includes(body.provider || "") ? body.provider : "openai") as "google" | "openai" | "stability" | "fal" | "replicate";
    const usage = await checkDailyGenerationLimit({ url: auth.url, anon: auth.anon, token: auth.token, ownerId: auth.user.id, serviceType: "image" });
    if (!usage.allowed) return Response.json({ error: usage.reason === "limit" ? "وصلت إلى حدك اليومي (" + usage.limit + " عملية). جرّب غداً أو انتقل إلى Pro." : "تعذر التحقق من حد الاستخدام. حاول بعد قليل." }, { status: usage.reason === "limit" ? 429 : 503 });
    if (body.realismBoost && usage.plan !== "pro") return Response.json({ error: "تحسين الواقعية المتقدم متاح لخطة Pro." }, { status: 403 });
    if (resolution === "4K" && (provider === "stability" || provider === "fal" || (provider === "replicate" && process.env.REPLICATE_IMAGE_SUPPORTS_4K !== "true"))) return Response.json({ error: "هذا المحرك لا يعلن دعماً مؤكداً لـ 4K في إعداداته الحالية. اختر نموذجاً يدعم 4K فعلياً." }, { status: 400 });
    if (body.realismBoost) prompt += "\n\nEnhance photorealism: physically accurate lighting and materials, natural skin and fine texture detail where relevant, realistic depth and optics, coherent shadows, subtle imperfections, lifelike color response. Preserve the requested subject and composition; avoid artificial-looking overprocessing.";

    const creditAmount = CREDIT_COSTS.image;
    const creditCheck = await ensureCreditBalance({ url: auth.url, ownerId: auth.user.id, email: auth.user.email, amount: creditAmount });
    if (!creditCheck.ok) return Response.json({ error: creditCheck.error }, { status: creditCheck.status });
    const operationId = randomUUID();
    const creditMetadata = { provider, resolution };
    const reserved = await chargeCredits({ url: auth.url, ownerId: auth.user.id, email: auth.user.email, amount: creditAmount, description: "إنشاء صورة", idempotencyKey: operationId, metadata: creditMetadata });
    if (!reserved.ok) return Response.json({ error: reserved.error }, { status: reserved.status });
    reservation = { url: auth.url, ownerId: auth.user.id, email: auth.user.email, amount: creditAmount, idempotencyKey: operationId, metadata: creditMetadata };

    let image = "";
    let mimeType = "image/png";
    let model = "";

    if (provider === "replicate") {
      const key = process.env.REPLICATE_API_TOKEN;
      const modelRef = process.env.REPLICATE_IMAGE_MODEL || "";
      if (!key || !/^[a-zA-Z0-9_-]+\/[a-zA-Z0-9_.-]+$/.test(modelRef)) {
        return Response.json({ error: "Replicate يحتاج REPLICATE_API_TOKEN وREPLICATE_IMAGE_MODEL بصيغة owner/model." }, { status: 503 });
      }
      model = modelRef;
      let inputTemplate: Record<string, unknown> = {};
      try {
        inputTemplate = JSON.parse(process.env.REPLICATE_IMAGE_INPUT_TEMPLATE || "{}");
      } catch {
        return Response.json({ error: "REPLICATE_IMAGE_INPUT_TEMPLATE يجب أن يكون JSON صالحاً." }, { status: 500 });
      }
      if (!inputTemplate || Array.isArray(inputTemplate) || typeof inputTemplate !== "object") {
        return Response.json({ error: "REPLICATE_IMAGE_INPUT_TEMPLATE يجب أن يكون كائناً JSON." }, { status: 500 });
      }
      const promptField = process.env.REPLICATE_IMAGE_PROMPT_FIELD || "prompt";
      if (!/^[a-zA-Z0-9_]+$/.test(promptField)) return Response.json({ error: "REPLICATE_IMAGE_PROMPT_FIELD غير صالح." }, { status: 500 });
      const replicateInput = { ...inputTemplate, [promptField]: prompt };
      if ("aspect_ratio" in replicateInput === false) replicateInput.aspect_ratio = "16:9";
      if ("output_format" in replicateInput === false) replicateInput.output_format = "png";
      const response = await fetch("https://api.replicate.com/v1/models/" + modelRef + "/predictions", {
        method: "POST",
        headers: { Authorization: "Bearer " + key, "Content-Type": "application/json", Prefer: "wait=60" },
        body: JSON.stringify({ input: replicateInput }),
        cache: "no-store",
        signal: AbortSignal.timeout(70000)
      });
      const prediction = await response.json();
      if (!response.ok || !prediction?.id) return Response.json({ error: "تعذر إرسال مهمة الصورة إلى Replicate. تحقق من صلاحية المفتاح وإعدادات النموذج." }, { status: 502 });
      let result = prediction;
      for (let attempt = 0; attempt < 8 && !["succeeded", "successful", "failed", "canceled"].includes(String(result.status || "").toLowerCase()); attempt++) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        const poll = await fetch("https://api.replicate.com/v1/predictions/" + encodeURIComponent(prediction.id), {
          headers: { Authorization: "Bearer " + key },
          cache: "no-store",
          signal: AbortSignal.timeout(12000)
        });
        if (!poll.ok) return Response.json({ error: "أُرسلت مهمة Replicate لكن تعذر التحقق من نتيجتها. راجع سجل المهمة قبل إعادة المحاولة." }, { status: 502 });
        result = await poll.json();
      }
      if (!["succeeded", "successful"].includes(String(result.status || "").toLowerCase())) {
        return Response.json({ error: result.status === "failed" ? "فشل نموذج Replicate: " + String(result.error || "خطأ من المزود.") : "ما زالت مهمة Replicate قيد المعالجة. أعد المحاولة بعد قليل من سجل المهام." }, { status: 502 });
      }
      const output = Array.isArray(result.output) ? result.output[0] : result.output;
      const imageUrl = typeof output === "string" ? output : typeof output?.url === "string" ? output.url : "";
      if (!imageUrl) return Response.json({ error: "لم يُرجع نموذج Replicate رابط صورة صالحاً." }, { status: 502 });
      let parsedImageUrl: URL;
      try { parsedImageUrl = new URL(imageUrl); } catch { return Response.json({ error: "رابط صورة Replicate غير صالح." }, { status: 502 }); }
      if (parsedImageUrl.protocol !== "https:" || !(parsedImageUrl.hostname === "replicate.delivery" || parsedImageUrl.hostname.endsWith(".replicate.delivery"))) {
        return Response.json({ error: "رابط الصورة الناتجة من Replicate ليس ضمن نطاق التنزيل الموثوق." }, { status: 502 });
      }
      const imageResponse = await fetch(parsedImageUrl, { cache: "no-store", signal: AbortSignal.timeout(30000) });
      if (!imageResponse.ok) return Response.json({ error: "تعذر تنزيل الصورة الناتجة من Replicate." }, { status: 502 });
      mimeType = imageResponse.headers.get("content-type") || "image/png";
      if (!mimeType.startsWith("image/")) return Response.json({ error: "نوع ملف الصورة الناتج من Replicate غير صالح." }, { status: 502 });
      image = Buffer.from(await imageResponse.arrayBuffer()).toString("base64");
    } else if (provider === "google") {
      const key = process.env.GOOGLE_AI_API_KEY || process.env.GEMINI_API_KEY;
      if (!key) return Response.json({ error: "Gemini Image غير مربوط. أضف GOOGLE_AI_API_KEY في إعدادات الخادم." }, { status: 503 });
      model = process.env.GEMINI_IMAGE_MODEL || "";
      if (!model.trim()) return Response.json({ error: "أضف GEMINI_IMAGE_MODEL من النماذج المتاحة في حسابك." }, { status: 503 });
      const supportsHighResolution = /gemini-(?:3\.1-flash-image|3-pro-image|nano-banana-2\.1)/.test(model);
      if ((resolution === "2K" || resolution === "4K") && !supportsHighResolution) return Response.json({ error: "نموذج Gemini المحدد لا يعلن دعم 2K و4K. اختر نموذج Gemini Image يدعم هذه الأحجام أو استخدم الوضع القياسي." }, { status: 400 });
      const imageSize = resolution === "1080p" ? "1K" : resolution;
      const response = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
        method: "POST",
        headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          input: prompt,
          response_format: { type: "image", aspect_ratio: "16:9", image_size: imageSize }
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(110000)
      });
      const data = await response.json();
      const outputImage = data.output_image || (data.steps || []).flatMap((step: any) => step.content || []).find((part: any) => part.type === "image");
      if (!response.ok || !outputImage?.data) return Response.json({ error: "تعذر إنشاء الصورة عبر Gemini. تحقق من المفتاح والنموذج." }, { status: 502 });
      image = outputImage.data;
      mimeType = outputImage.mime_type || "image/png";
    } else if (provider === "fal") {
      const key = process.env.FAL_KEY;
      const endpoint = process.env.FAL_IMAGE_MODEL || "";
      if (!key || !/^[a-zA-Z0-9._/-]+$/.test(endpoint) || endpoint.includes("..")) return Response.json({ error: "FLUX عبر fal يحتاج FAL_KEY ونقطة نهاية FAL_IMAGE_MODEL صالحة." }, { status: 503 });
      model = endpoint;
      const sizes: Record<string, { width: number; height: number }> = {
        "1080p": { width: 1536, height: 864 },
        "2K": { width: 2048, height: 1152 }
      };
      const response = await fetch("https://fal.run/" + endpoint, {
        method: "POST",
        headers: { Authorization: "Key " + key, "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, image_size: sizes[resolution], output_format: "png", sync_mode: true }),
        cache: "no-store",
        signal: AbortSignal.timeout(110000)
      });
      const data = await response.json();
      if (!response.ok || !data.images?.[0]?.url) return Response.json({ error: "تعذر إنشاء الصورة عبر FLUX. تحقق من FAL_KEY ونقطة النهاية." }, { status: 502 });
      const imageUrl = data.images[0].url as string;
      if (imageUrl.startsWith("data:")) {
        const match = imageUrl.match(/^data:([^;]+);base64,(.+)$/);
        if (!match) return Response.json({ error: "عاد FLUX ببيانات صورة غير صالحة." }, { status: 502 });
        mimeType = match[1];
        image = match[2];
      } else {
        const imageHost = new URL(imageUrl).hostname;
        if (imageHost !== "storage.googleapis.com" && !imageHost.endsWith(".fal.media")) return Response.json({ error: "عاد FLUX برابط صورة من مضيف غير معتمد." }, { status: 502 });
        const imageResponse = await fetch(imageUrl, { cache: "no-store", signal: AbortSignal.timeout(30000) });
        if (!imageResponse.ok) return Response.json({ error: "تعذر تنزيل الصورة الناتجة من FLUX." }, { status: 502 });
        mimeType = imageResponse.headers.get("content-type") || "image/png";
        image = Buffer.from(await imageResponse.arrayBuffer()).toString("base64");
      }
    } else if (provider === "stability") {
      const key = process.env.STABILITY_API_KEY;
      if (!key) return Response.json({ error: "Stability AI غير مربوط. أضف STABILITY_API_KEY في إعدادات الخادم." }, { status: 503 });
      const endpoint = process.env.STABILITY_IMAGE_ENDPOINT || "ultra";
      if (!["ultra", "core", "sd3-large", "sd3-large-turbo", "sd3-medium"].includes(endpoint)) return Response.json({ error: "نقطة نهاية Stability غير معروفة." }, { status: 500 });
      model = "stable-image-" + endpoint;
      const form = new FormData();
      form.set("prompt", prompt);
      form.set("aspect_ratio", "16:9");
      form.set("output_format", "png");
      const response = await fetch("https://api.stability.ai/v2beta/stable-image/generate/" + endpoint, {
        method: "POST",
        headers: { Authorization: "Bearer " + key, Accept: "image/*" },
        body: form,
        cache: "no-store",
        signal: AbortSignal.timeout(110000)
      });
      if (!response.ok) return Response.json({ error: "تعذر إنشاء الصورة عبر Stability AI. تحقق من المفتاح ورصيد الحساب." }, { status: 502 });
      const imageBytes = Buffer.from(await response.arrayBuffer());
      image = imageBytes.toString("base64");
      mimeType = response.headers.get("content-type") || "image/png";
    } else {
      const key = process.env.OPENAI_API_KEY;
      if (!key) return Response.json({ error: "OpenAI Images غير مربوط. أضف OPENAI_API_KEY في إعدادات الخادم." }, { status: 503 });
      model = process.env.OPENAI_IMAGE_MODEL || "";
      if (!model.trim()) return Response.json({ error: "أضف OPENAI_IMAGE_MODEL من النماذج المتاحة في حسابك." }, { status: 503 });
      const supportsCustomSizes = /^gpt-image-2(?:$|-)|^gpt-image-2\.5-(?:sunburst|flare)(?:$|-)|^gpt-image-2\.6-(?:sunburst|flare)(?:$|-)/.test(model);
      if ((resolution === "2K" || resolution === "4K") && !supportsCustomSizes) return Response.json({ error: "النموذج المحدد لا يدعم أحجام 2K و4K المخصصة. استخدم نموذج GPT Image 2 أو 2.5/2.6، أو اختر Gemini Image." }, { status: 400 });
      const sizes: Record<string, string> = { "1080p": "1536x1024", "2K": "2560x1440", "4K": "3840x2160" };
      const safetyIdentifier = createHash("sha256").update(auth.user.id).digest("hex");
      const response = await fetch("https://api.openai.com/v1/images/generations", {
        method: "POST",
        headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
        body: JSON.stringify({ model, prompt, size: sizes[resolution], quality: "high", output_format: "png", n: 1, safety_identifier: safetyIdentifier }),
        cache: "no-store",
        signal: AbortSignal.timeout(110000)
      });
      const data = await response.json();
      if (!response.ok) return Response.json({ error: "تعذر إنشاء الصورة عبر OpenAI. تحقق من صلاحية المفتاح وإتاحة النموذج والحجم." }, { status: 502 });
      image = data.data?.[0]?.b64_json || "";
    }

    if (!image) return Response.json({ error: "لم يرجع المحرك ملف صورة صالحاً." }, { status: 502 });
    const dimensions = readImageDimensions(image);
    if (resolution === "2K" || resolution === "4K") {
      const minimum = resolution === "2K" ? { width: 2048, height: 1152 } : { width: 3840, height: 2160 };
      if (!dimensions || dimensions.width < minimum.width || dimensions.height < minimum.height) {
        return Response.json({
          error: "المحرك لم يُرجع ملف صورة بالأبعاد المطلوبة فعلياً. لم يتم اعتماد النتيجة وسيتم استرداد النقاط.",
          requestedResolution: resolution,
          actualDimensions: dimensions
        }, { status: 502 });
      }
    }
    const outputResolution = dimensions ? dimensions.width + "x" + dimensions.height : provider === "stability" ? "model-default" : provider === "openai" && resolution === "1080p" ? "1536x1024" : resolution;
    await recordJob(auth.url, auth.token, auth.anon, auth.user.id, prompt, provider, model, outputResolution);
    generationSucceeded = true;
    return Response.json({ image, mimeType, resolution: outputResolution, requestedResolution: resolution, width: dimensions?.width ?? null, height: dimensions?.height ?? null, model, provider }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "انتهت مهلة إنشاء الصورة أو حدث خطأ غير متوقع. حاول مرة أخرى." }, { status: 500 });
  } finally {
    if (reservation && !generationSucceeded) {
      await refundCredits({
        url: reservation.url, ownerId: reservation.ownerId, email: reservation.email,
        amount: reservation.amount, description: "استرداد نقاط إنشاء صورة لم تكتمل",
        idempotencyKey: "failed-" + reservation.idempotencyKey, metadata: reservation.metadata
      });
    }
  }
}