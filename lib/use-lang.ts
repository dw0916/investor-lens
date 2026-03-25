"use client";

import { useState, useEffect } from "react";

export type Lang = "en" | "ko";
const KEY = "il_lang";
const EVENT = "il_lang_change";

export function useLang() {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    const saved = localStorage.getItem(KEY) as Lang | null;
    if (saved === "ko") setLangState("ko");

    const handler = (e: Event) => {
      const l = (e as CustomEvent<Lang>).detail;
      setLangState(l);
    };
    window.addEventListener(EVENT, handler);
    return () => window.removeEventListener(EVENT, handler);
  }, []);

  function setLang(l: Lang) {
    setLangState(l);
    localStorage.setItem(KEY, l);
    window.dispatchEvent(new CustomEvent<Lang>(EVENT, { detail: l }));
  }

  return { lang, setLang };
}
