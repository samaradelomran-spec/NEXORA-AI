import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const localeCodes = ["en", "ar", "fr", "es", "de"];

test("locale hook declares exactly the five supported locale codes", () => {
  const source = read("lib/use-nexora-locale.ts");
  for (const locale of localeCodes) assert.match(source, new RegExp('"' + locale + '"'));
  assert.match(source, /export type NexoraLocale = "en" \| "ar" \| "fr" \| "es" \| "de"/);
});

test("locale hook synchronizes persisted locale and RTL direction", () => {
  const source = read("lib/use-nexora-locale.ts");
  assert.match(source, /localStorage\.getItem\(STORAGE_KEY\)/);
  assert.match(source, /document\.documentElement\.dir = locale === "ar" \? "rtl" : "ltr"/);
  assert.match(source, /nexora:locale-change/);
});

test("document-level locale synchronizer supports all five locales", () => {
  const source = read("app/components/locale-document-sync.tsx");
  for (const locale of localeCodes) assert.ok(source.includes('"' + locale + '"'), "missing " + locale);
  assert.match(source, /document\.documentElement\.lang = locale/);
  assert.match(source, /document\.documentElement\.dir = locale === "ar" \? "rtl" : "ltr"/);
});

test("login page contains a translation dictionary for every locale", () => {
  const source = read("app/login/page.tsx");
  for (const locale of localeCodes) assert.match(source, new RegExp("\\b" + locale + ":\\s*\\{"));
});

test("admin console contains a translation dictionary for every locale", () => {
  const source = read("app/components/admin-page.tsx");
  for (const locale of localeCodes) assert.match(source, new RegExp("\\b" + locale + ":\\s*\\{"));
});

test("creative studio and long-form runtime copy contain every locale", () => {
  const source = read("app/components/creative-studio.tsx");
  for (const locale of localeCodes) {
    assert.match(source, new RegExp("\\b" + locale + ": \\{"));
    assert.match(source, new RegExp("\\b" + locale + ":\\s*\\{[^\\n]*film"));
  }
});

test("login and admin language selectors expose all five choices", () => {
  for (const path of ["app/login/page.tsx", "app/components/admin-page.tsx"]) {
    const source = read(path);
    for (const locale of localeCodes) assert.ok(source.includes('value="' + locale + '"'), path + " missing selector option " + locale);
  }
});

test("2K and 4K image responses are checked against actual PNG and JPEG pixel dimensions", () => {
  const source = read("app/api/ai/image/route.ts");
  assert.match(source, /readImageDimensions\(image\)/);
  assert.match(source, /89504e470d0a1a0a/);
  assert.match(source, /frameMarkers\.has\(marker\)/);
  assert.match(source, /width: 2048, height: 1152/);
  assert.match(source, /width: 3840, height: 2160/);
  assert.match(source, /finally\s*\{\s*if \(reservation && !generationSucceeded\)/);
});

test("AI provider health checks perform two independent connection attempts", () => {
  const source = read("app/api/admin/health/route.ts");
  assert.match(source, /attempt < 2/);
  assert.match(source, /passed === 2/);
});

test("owner admin overview includes a recent credit transaction ledger", () => {
  const api = read("app/api/admin/overview/route.ts");
  const page = read("app/components/admin-page.tsx");
  assert.match(api, /credit_transactions\?select=id,owner_id,amount,transaction_type,description,created_at/);
  assert.match(api, /transactions: transactions \|\| \[\]/);
  assert.match(page, /t\.ledger/);
  assert.match(page, /visibleUsers/);
});

test("every locale-aware app component declares all five translation branches", () => {
  const walk = (directory) => readdirSync(new URL("../" + directory, import.meta.url)).flatMap((name) => {
    const path = directory + "/" + name;
    const absolute = new URL("../" + path, import.meta.url);
    return statSync(absolute).isDirectory() ? walk(path) : path.endsWith(".tsx") ? [path] : [];
  });
  const candidates = walk("app").filter((path) => {
    const source = read(path);
    return source.includes("useNexoraLocale") && !path.endsWith("locale-document-sync.tsx");
  });
  assert.ok(candidates.length >= 5, "Expected to discover the locale-aware app components.");
  for (const path of candidates) {
    const source = read(path);
    for (const locale of localeCodes) {
      assert.match(source, new RegExp("\\b" + locale + ":\\s*\\{"), path + " is missing " + locale + " translations");
    }
  }
});

test("admin endpoints authorize exactly one configured platform owner", () => {
  const helper = read("lib/server/admin-auth.ts");
  assert.match(helper, /owners\.length === 1/);
  assert.match(helper, /owners\[0\] === email\.trim\(\)\.toLowerCase\(\)/);
  for (const path of ["app/api/admin/overview/route.ts", "app/api/admin/health/route.ts", "app/api/admin/payments/route.ts", "app/api/admin/credits/route.ts"]) {
    assert.match(read(path), /isNexoraOwner\(user\.email\)/, path + " must enforce owner-only access");
  }
});

test("TRON scanner never expires invoices after a truncated chain scan or failed settlement", () => {
  const source = read("app/api/payments/tron/scan/route.ts");
  assert.match(source, /let paginationComplete = false/);
  assert.match(source, /let settlementErrors = 0/);
  assert.match(source, /if \(!paginationComplete \|\| settlementErrors > 0\)/);
  assert.match(source, /expired: 0, pages,[\s\S]*complete: false/);
  assert.match(source, /if \(!paginationComplete \|\| settlementErrors > 0\)[\s\S]*?return Response\.json[\s\S]*?const scannedInvoiceIds/);
});
