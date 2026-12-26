"use client";

import { useCallback, useEffect, useState } from "react";
import { KEY_STORAGE } from "@/lib/sarvam/client";

const CHANGED = "gullak:sarvam-key";

/** One key shared by every Sarvam feature on the page. */
export function useSarvamKey() {
  const [apiKey, setApiKey] = useState("");

  useEffect(() => {
    const read = () => setApiKey(localStorage.getItem(KEY_STORAGE) ?? "");
    read();
    window.addEventListener(CHANGED, read);
    return () => window.removeEventListener(CHANGED, read);
  }, []);

  const saveKey = useCallback((value: string) => {
    if (value.trim()) localStorage.setItem(KEY_STORAGE, value.trim());
    else localStorage.removeItem(KEY_STORAGE);
    window.dispatchEvent(new Event(CHANGED));
  }, []);

  return { apiKey, saveKey };
}
