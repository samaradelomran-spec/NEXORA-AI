import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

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
