"use client";

import { useEffect } from "react";

const STORAGE_KEY = "nexora-locale";
const EVENT_NAME = "nexora:locale-change";
const SUPPORTED = new Set(["en", "ar", "fr", "es", "de"]);

function applyLocale(value: string | null) {
  const locale = value && SUPPORTED.has(value) ? value : "en";
  document.documentElement.lang = locale;
  document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
}

export function LocaleDocumentSync() {
  useEffect(() => {
    try {
      applyLocale(window.localStorage.getItem(STORAGE_KEY));
    } catch {
      applyLocale("en");
    }

    const onLocaleChange = (event: Event) => {
      applyLocale((event as CustomEvent<string>).detail);
    };
    window.addEventListener(EVENT_NAME, onLocaleChange);
    return () => window.removeEventListener(EVENT_NAME, onLocaleChange);
  }, []);

  return null;
}
