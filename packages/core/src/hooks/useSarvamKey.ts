"use client";

import { useCallback, useEffect, useState } from "react";
import { KEY_STORAGE } from "../sarvam/client";
import { storage } from "../storage";

/** One key shared by every Sarvam feature on the page. */
export function useSarvamKey() {
  const [apiKey, setApiKey] = useState("");

  useEffect(() => {
    const read = () => setApiKey(storage.getItem(KEY_STORAGE) ?? "");
    read();
    return storage.subscribe((key) => {
      if (key === KEY_STORAGE) read();
    });
  }, []);

  const saveKey = useCallback((value: string) => {
    if (value.trim()) storage.setItem(KEY_STORAGE, value.trim());
    else storage.removeItem(KEY_STORAGE);
  }, []);

  return { apiKey, saveKey };
}
