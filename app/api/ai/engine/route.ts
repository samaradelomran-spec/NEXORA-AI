import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

type Task = "chat" | "image" | "video" | "audio" | "music" | "transcribe";
const routes: Record<Task, string> = {
  chat: "/api/ai/chat",
  image: "/api/ai/image",
  video: "/api/ai/video",
  audio: "/api/ai/audio",
  music: "/api/ai/music",
  transcribe: "/api/ai/transcribe"
};

function configured(name: string) {
  return Boolean(process.env[name]?.trim());
}

function choose(task: Task, body: Record<string, unknown> | null, kind: string | null): string | null {
  const candidates: Record<Task, Array<[string, string[]]>> = {
    chat: [
      ["openai", ["OPENAI_API_KEY", "OPENAI_MODEL"]],
      ["google", ["GOOGLE_AI_API_KEY", "GEMINI_MODEL"]],
      ["google", ["GEMINI_API_KEY", "GEMINI_MODEL"]],
      ["anthropic", ["ANTHROPIC_API_KEY", "ANTHROPIC_MODEL"]],
      ["deepseek", ["DEEPSEEK_API_KEY", "DEEPSEEK_MODEL"]],
      ["groq", ["GROQ_API_KEY", "GROQ_MODEL"]],
      ["mistral", ["MISTRAL_API_KEY", "MISTRAL_MODEL"]],
      ["xai", ["XAI_API_KEY", "XAI_MODEL"]],
      ["cohere", ["COHERE_API_KEY", "COHERE_MODEL"]],
      ["together", ["TOGETHER_API_KEY", "TOGETHER_MODEL"]],
      ["fireworks", ["FIREWORKS_API_KEY", "FIREWORKS_MODEL"]]
    ],
    image: [
      ["google", ["GOOGLE_AI_API_KEY", "GEMINI_IMAGE_MODEL"]],
      ["google", ["GEMINI_API_KEY", "GEMINI_IMAGE_MODEL"]],
      ["openai", ["OPENAI_API_KEY", "OPENAI_IMAGE_MODEL"]],
      ["fal", ["FAL_KEY", "FAL_IMAGE_MODEL"]],
      ["replicate", ["REPLICATE_API_TOKEN", "REPLICATE_IMAGE_MODEL"]],
      ["stability", ["STABILITY_API_KEY"]]
    ],
    video: [
      ["fal", ["FAL_KEY", "FAL_VIDEO_MODEL"]],
      ["runway", ["RUNWAY_API_KEY", "RUNWAY_VIDEO_MODEL"]],
      ["kling", ["KLING_API_KEY"]],
      ["luma", ["LUMA_API_KEY", "LUMA_VIDEO_MODEL"]],
      ["google", ["GOOGLE_AI_API_KEY", "GEMINI_VIDEO_MODEL"]],
      ["google", ["GEMINI_API_KEY", "GEMINI_VIDEO_MODEL"]]
    ],
    audio: [
      ["elevenlabs", ["ELEVENLABS_API_KEY", "ELEVENLABS_DEFAULT_VOICE_ID", "ELEVENLABS_MODEL"]],
      ["google", ["GOOGLE_AI_API_KEY", "GEMINI_TTS_MODEL"]],
      ["google", ["GEMINI_API_KEY", "GEMINI_TTS_MODEL"]]
    ],
    music: [["runway", ["RUNWAY_API_KEY", kind === "sfx" ? "RUNWAY_SFX_MODEL" : "RUNWAY_MUSIC_MODEL"]]],
    transcribe: [
      ["deepgram", ["DEEPGRAM_API_KEY"]],
      ["assemblyai", ["ASSEMBLYAI_API_KEY"]]
    ]
  };
  let ordered = candidates[task];
  if (task === "image") {
    const resolution = String(body?.resolution || "1080p");
    if (resolution === "2K" || resolution === "4K") {
      const geminiHighRes = /gemini-(?:3\.1-flash-image|3-pro-image|nano-banana-2\.1)/.test(process.env.GEMINI_IMAGE_MODEL || "");
      const openAIHighRes = /^gpt-image-2(?:$|-)|^gpt-image-2\.5-(?:sunburst|flare)(?:$|-)|^gpt-image-2\.6-(?:sunburst|flare)(?:$|-)/.test(process.env.OPENAI_IMAGE_MODEL || "");
      ordered = ordered.filter(([id]) =>
        (id === "google" && geminiHighRes) ||
        (id === "openai" && openAIHighRes) ||
        (id === "fal" && resolution === "2K") ||
        (id === "replicate" && ((resolution === "2K" && process.env.REPLICATE_IMAGE_SUPPORTS_2K === "true") || (resolution === "4K" && process.env.REPLICATE_IMAGE_SUPPORTS_4K === "true")))
      );
      const priority = resolution === "4K" ? ["google", "openai", "replicate"] : ["google", "openai", "fal", "replicate"];
      ordered = [...ordered].sort((a, b) => priority.indexOf(a[0]) - priority.indexOf(b[0]));
    }
  }
  if (task === "video") {
    const resolution = String(body?.resolution || "720p");
    if (resolution === "4K") {
      ordered = ordered.filter(([id]) =>
        (id === "runway" && process.env.RUNWAY_VIDEO_MODEL === "seedance2_5") ||
        id === "google" ||
        id === "kling" ||
        (id === "fal" && process.env.FAL_VIDEO_SUPPORTS_4K === "true")
      );
      const priority = ["runway", "google", "kling", "fal"];
      ordered = [...ordered].sort((a, b) => priority.indexOf(a[0]) - priority.indexOf(b[0]));
    } else if (resolution === "2K") {
      ordered = ordered.filter(([id]) => id === "fal");
      const priority = ["fal"];
      ordered = [...ordered].sort((a, b) => priority.indexOf(a[0]) - priority.indexOf(b[0]));
    } else if (resolution === "1080p") {
      ordered = ordered.filter(([id]) => id !== "runway" || process.env.RUNWAY_VIDEO_MODEL === "seedance2_5");
    }
  }
  return ordered.find(([, keys]) => keys.every(configured))?.[0] ?? null;
}

export async function POST(request: NextRequest) {
  const contentType = request.headers.get("content-type") || "";
  let taskValue: string | null = null;
  let body: Record<string, unknown> | null = null;
  let form: FormData | null = null;

  try {
    if (contentType.includes("multipart/form-data")) {
      form = await request.formData();
      taskValue = String(form.get("task") || "");
    } else {
      body = await request.json() as Record<string, unknown>;
      taskValue = typeof body.task === "string" ? body.task : null;
    }
  } catch {
    return Response.json({ error: "تعذر قراءة طلب NEXORA CORE." }, { status: 400 });
  }

  if (!taskValue || !(taskValue in routes)) {
    return Response.json({ error: "حدد نوع مهمة مدعوماً: chat, image, video, audio, music, transcribe." }, { status: 400 });
  }
  const task = taskValue as Task;
  const requested = typeof body?.provider === "string" ? body.provider : typeof form?.get("provider") === "string" ? String(form?.get("provider")) : "";
  const kind = typeof body?.kind === "string" ? body.kind : typeof form?.get("kind") === "string" ? String(form.get("kind")) : null;
  const provider = !requested || requested === "auto" ? choose(task, body, kind) : requested;
  if (!provider) {
    const resolution = typeof body?.resolution === "string" ? body.resolution : "";
    const needsResolutionSupport = ["2K", "4K"].includes(resolution) && ["image", "video"].includes(task);
    return Response.json({
      error: needsResolutionSupport
        ? "لا يوجد محرك مهيأ يدعم الدقة المطلوبة (" + resolution + "). اختر محركاً ونموذجاً يدعمان هذا الحجم، أو جرّب الوضع القياسي."
        : "لا يوجد مزوّد مهيأ لهذه المهمة. أضف مفاتيح API ومعرّفات النماذج المطلوبة في إعدادات الخادم.",
      task,
      setup: true
    }, { status: 503 });
  }

  if (body) {
    delete body.task;
    body.provider = provider;
  } else if (form) {
    form.delete("task");
    form.set("provider", provider);
  }

  const headers = new Headers();
  const authorization = request.headers.get("authorization");
  if (authorization) headers.set("authorization", authorization);
  if (body) headers.set("content-type", "application/json");
  const target = new URL(routes[task], request.url);
  try {
    const upstream = await fetch(target, {
      method: "POST",
      headers,
      body: body ? JSON.stringify(body) : form,
      cache: "no-store",
      signal: AbortSignal.timeout(125000)
    });
    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        "content-type": upstream.headers.get("content-type") || "application/json",
        "cache-control": "no-store",
        "x-nexora-core": "1",
        "x-nexora-provider": provider
      }
    });
  } catch {
    return Response.json({ error: "تعذر الوصول إلى محرك التنفيذ الداخلي. حاول مجدداً." }, { status: 502 });
  }
}
