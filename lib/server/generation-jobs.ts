type UsageArgs = { url: string; anon: string; token: string; ownerId: string; serviceType: string; requestId?: string };

const fallbackLimits: Record<string, { free: number; pro: number }> = {
  assistant: { free: 10, pro: 40 },
  web: { free: 3, pro: 15 },
  games: { free: 3, pro: 15 },
  cinema: { free: 3, pro: 15 },
  series: { free: 3, pro: 15 },
  image: { free: 1, pro: 2 },
  video: { free: 1, pro: 1 },
  audio: { free: 2, pro: 5 },
  music: { free: 1, pro: 1 },
  sound_effect: { free: 2, pro: 5 }
};

export async function checkDailyGenerationLimit(args: UsageArgs): Promise<
  { allowed: true; used: number; limit: number; plan: "free" | "pro" } |
  { allowed: false; used: number; limit: number; plan: "free" | "pro"; reason: "limit" | "database" }
> {
  const headers = { apikey: args.anon, Authorization: "Bearer " + args.token };
  try {
    const identityResponse = await fetch(args.url + "/auth/v1/user", { headers, cache: "no-store", signal: AbortSignal.timeout(12000) });
    if (identityResponse.ok) {
      const identity = await identityResponse.json() as { email?: string };
      const admins = (process.env.NEXORA_ADMIN_EMAILS || "").split(",").map((value) => value.trim().toLowerCase()).filter(Boolean);
      if (identity.email && admins.includes(identity.email.toLowerCase())) {
        return { allowed: true, used: 0, limit: 2_147_483_647, plan: "pro" };
      }
    }
    const subscriptionResponse = await fetch(
      args.url + "/rest/v1/subscriptions?owner_id=eq." + encodeURIComponent(args.ownerId) + "&select=plan,status&limit=1",
      { headers, cache: "no-store", signal: AbortSignal.timeout(12000) }
    );
    let plan: "free" | "pro" = "free";
    if (subscriptionResponse.ok) {
      const subscriptions = await subscriptionResponse.json();
      if (subscriptions?.[0]?.plan === "pro" && ["active", "trialing"].includes(subscriptions[0].status)) plan = "pro";
    }

    const limitsResponse = await fetch(
      args.url + "/rest/v1/plan_limits?plan=eq." + plan + "&service_type=eq." + encodeURIComponent(args.serviceType) + "&select=daily_generation_limit&limit=1",
      { headers, cache: "no-store", signal: AbortSignal.timeout(12000) }
    );
    const fallback = fallbackLimits[args.serviceType] || fallbackLimits.assistant;
    let limit = fallback[plan];
    if (limitsResponse.ok) {
      const rows = await limitsResponse.json();
      const configuredLimit = Number(rows?.[0]?.daily_generation_limit);
      if (Number.isFinite(configuredLimit) && configuredLimit >= 0) limit = configuredLimit;
    }

    let hasExistingRequest = false;
    if (args.requestId) {
      const existingQuery = new URLSearchParams({
        owner_id: "eq." + args.ownerId,
        request_id: "eq." + args.requestId,
        select: "id",
        limit: "1"
      });
      const existingResponse = await fetch(args.url + "/rest/v1/generation_jobs?" + existingQuery.toString(), {
        headers, cache: "no-store", signal: AbortSignal.timeout(12000)
      });
      if (!existingResponse.ok) return { allowed: false, used: 0, limit, plan, reason: "database" };
      const existingRows = await existingResponse.json() as Array<{ id?: string }>;
      hasExistingRequest = typeof existingRows?.[0]?.id === "string";
    }

    const midnight = new Date();
    midnight.setUTCHours(0, 0, 0, 0);
    const query = "?owner_id=eq." + encodeURIComponent(args.ownerId) +
      "&service_type=eq." + encodeURIComponent(args.serviceType) +
      "&created_at=gte." + encodeURIComponent(midnight.toISOString()) +
      "&status=in.(processing,queued,completed)&select=id";
    const countResponse = await fetch(args.url + "/rest/v1/generation_jobs" + query, {
      method: "HEAD",
      headers: { ...headers, Prefer: "count=exact", Range: "0-0" },
      cache: "no-store", signal: AbortSignal.timeout(12000)
    });
    if (!countResponse.ok) return { allowed: false, used: 0, limit, plan, reason: "database" };
    const contentRange = countResponse.headers.get("content-range") || "";
    const totalText = contentRange.split("/")[1];
    const used = totalText && totalText !== "*" ? Number(totalText) : 0;
    if (!Number.isFinite(used)) return { allowed: false, used: 0, limit, plan, reason: "database" };
    return used >= limit && !hasExistingRequest
      ? { allowed: false, used, limit, plan, reason: "limit" }
      : { allowed: true, used, limit, plan };
  } catch {
    const fallback = fallbackLimits[args.serviceType] || fallbackLimits.assistant;
    return { allowed: false, used: 0, limit: fallback.free, plan: "free", reason: "database" };
  }
}

type ReservationArgs = {
  url: string;
  ownerId: string;
  serviceType: string;
  prompt: string;
  dailyLimit: number;
  requestId: string;
};

type ReservationResult =
  | { ok: true; jobId: string; used: number; limit: number; duplicate: boolean; status: string; result: Record<string, unknown> }
  | { ok: false; reason: "limit" | "database"; used: number; limit: number };

type ReservationRpcResult = {
  allowed?: boolean;
  duplicate?: boolean;
  job_id?: string | null;
  status?: string | null;
  result?: Record<string, unknown> | null;
  used?: number;
  daily_limit?: number;
};

function serviceRoleHeaders() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return key ? { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" } : null;
}

async function findReservedJob(args: ReservationArgs, headers: Record<string, string>): Promise<{ id: string; status: string; result: Record<string, unknown> } | null> {
  try {
    const query = new URLSearchParams({
      owner_id: "eq." + args.ownerId,
      request_id: "eq." + args.requestId,
      select: "id,status,result,prompt",
      limit: "1"
    });
    const response = await fetch(args.url + "/rest/v1/generation_jobs?" + query.toString(), {
      headers, cache: "no-store", signal: AbortSignal.timeout(5000)
    });
    if (!response.ok) return null;
    const rows = await response.json() as Array<{ id?: string; status?: string; result?: Record<string, unknown>; prompt?: string }>;
    const row = rows?.[0];
    if (typeof row?.id !== "string" || row.prompt !== args.prompt || typeof row.status !== "string") return null;
    return { id: row.id, status: row.status, result: row.result || {} };
  } catch {
    return null;
  }
}

export async function reserveGenerationJob(args: ReservationArgs): Promise<ReservationResult> {
  const headers = serviceRoleHeaders();
  if (!headers || !args.url) return { ok: false, reason: "database", used: 0, limit: args.dailyLimit };

  try {
    const response = await fetch(args.url + "/rest/v1/rpc/nexora_reserve_generation_job", {
      method: "POST",
      headers,
      body: JSON.stringify({
        p_owner_id: args.ownerId,
        p_service_type: args.serviceType,
        p_prompt: args.prompt,
        p_daily_limit: args.dailyLimit,
        p_request_id: args.requestId
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(12000)
    });
    if (!response.ok) return { ok: false, reason: "database", used: 0, limit: args.dailyLimit };

    const result = await response.json() as ReservationRpcResult;
    const used = Number(result.used ?? 0);
    const limit = Number(result.daily_limit ?? args.dailyLimit);
    if (result.allowed === true && typeof result.job_id === "string") {
      return {
        ok: true,
        jobId: result.job_id,
        used,
        limit,
        duplicate: result.duplicate === true,
        status: typeof result.status === "string" ? result.status : "processing",
        result: result.result && typeof result.result === "object" ? result.result : {}
      };
    }
    if (result.allowed === false) return { ok: false, reason: "limit", used, limit };
    return { ok: false, reason: "database", used, limit };
  } catch {
    // The database may have committed before the HTTP timeout; recover by request UUID.
    const existing = await findReservedJob(args, headers);
    if (existing) return { ok: true, jobId: existing.id, used: 0, limit: args.dailyLimit, duplicate: true, status: existing.status, result: existing.result };
    return { ok: false, reason: "database", used: 0, limit: args.dailyLimit };
  }
}
