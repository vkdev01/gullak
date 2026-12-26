"use client";

import { useCallback, useEffect, useState } from "react";
import { CHAT_MODELS, MODEL_STORAGE } from "@/lib/sarvam/client";

const CHANGED = "gullak:chat-model";

/** One choice shared by the message bar and Settings. */
export function useChatModel() {
  const [model, setModel] = useState(CHAT_MODELS[0].id);

  useEffect(() => {
    const read = () => setModel(localStorage.getItem(MODEL_STORAGE) ?? CHAT_MODELS[0].id);
    read();
    window.addEventListener(CHANGED, read);
    return () => window.removeEventListener(CHANGED, read);
  }, []);

  const saveModel = useCallback((value: string) => {
    localStorage.setItem(MODEL_STORAGE, value);
    window.dispatchEvent(new Event(CHANGED));
  }, []);

  return { model, saveModel };
}
