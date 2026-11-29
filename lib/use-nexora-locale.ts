"use client";

import { useCallback, useEffect, useState } from "react";

export type NexoraLocale = "en" | "ar" | "fr" | "es" | "de";
const STORAGE_KEY = "nexora-locale";
const EVENT_NAME = "nexora:locale-change";

export function useNexoraLocale() {
  const [locale, setLocaleState] = useState<NexoraLocale>("en");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "en" || saved === "ar" || saved === "fr" || saved === "es" || saved === "de") {
        setLocaleState(saved);
      }
    } catch { /* Storage may be unavailable in private browsing. */ }
    const sync = (event: Event) => {
      const next = (event as CustomEvent<NexoraLocale>).detail;
      if (next === "en" || next === "ar" || next === "fr" || next === "es" || next === "de") setLocaleState(next);
    };
    window.addEventListener(EVENT_NAME, sync);
    return () => window.removeEventListener(EVENT_NAME, sync);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
  }, [locale]);

  const setLocale = useCallback((next: NexoraLocale) => {
    setLocaleState(next);
    try { window.localStorage.setItem(STORAGE_KEY, next); } catch { /* Keep the current page usable. */ }
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: next }));
  }, []);

  return { locale, setLocale, isRtl: locale === "ar" };
}
