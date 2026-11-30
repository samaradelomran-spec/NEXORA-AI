import assert from "node:assert/strict";
import { spawn } from "node:child_process";

const port = Number(process.env.PORT || 3187);
const base = "http://127.0.0.1:" + port;
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port)], {
  stdio: "ignore",
  env: { ...process.env, PORT: String(port) }
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function waitForServer() {
  for (let attempt = 0; attempt < 40; attempt++) {
    if (server.exitCode !== null) throw new Error("Next.js server exited before becoming ready.");
    try {
      const response = await fetch(base + "/api/system/status", { signal: AbortSignal.timeout(1500) });
      if (response.ok) return;
    } catch { /* Wait for the local server to finish booting. */ }
    await sleep(750);
  }
  throw new Error("Next.js server did not become ready in 30 seconds.");
}

try {
  await waitForServer();
  const checks = [
    ["public homepage", "/", 200, "GET"],
    ["login page", "/login", 200, "GET"],
    ["pricing page", "/pricing", 200, "GET"],
    ["workspace route", "/workspace", 200, "GET"],
    ["admin console route shell", "/admin", 200, "GET"],
    ["assistant studio route", "/studios/assistant", 200, "GET"],
    ["image studio route", "/studios/images", 200, "GET"],
    ["video studio route", "/studios/videos", 200, "GET"],
    ["cinema studio route", "/studios/cinema", 200, "GET"],
    ["public system status", "/api/system/status", 200, "GET"],
    ["admin overview rejects anonymous access", "/api/admin/overview", 401, "GET"],
    ["owner earnings rejects anonymous access", "/api/admin/earnings", 401, "GET"],
    ["owner withdrawal rejects anonymous access", "/api/admin/earnings", 401, "POST"],
    ["admin health rejects anonymous access", "/api/admin/health", 401, "POST"],
    ["USDT invoice creation rejects anonymous access", "/api/credits/checkout", 401, "POST"],
    ["TRON scanner rejects anonymous access", "/api/payments/tron/scan", 401, "GET"]
  ];
  for (const [label, path, expected, method] of checks) {
    const response = await fetch(base + path, { method, signal: AbortSignal.timeout(8000) });
    assert.equal(response.status, expected, label + " returned HTTP " + response.status);
    console.log("PASS " + label + " (" + response.status + ")");
  }
} finally {
  server.kill("SIGTERM");
}
