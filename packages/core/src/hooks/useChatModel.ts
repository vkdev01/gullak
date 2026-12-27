"use client";

import { useCallback, useEffect, useState } from "react";
import { CHAT_MODELS, MODEL_STORAGE } from "../sarvam/client";
import { storage } from "../storage";

/** One choice shared by the message bar and Settings. */
export function useChatModel() {
  const [model, setModel] = useState(CHAT_MODELS[0].id);

  useEffect(() => {
    const read = () => setModel(storage.getItem(MODEL_STORAGE) ?? CHAT_MODELS[0].id);
    read();
    return storage.subscribe((key) => {
      if (key === MODEL_STORAGE) read();
    });
  }, []);

  const saveModel = useCallback((value: string) => {
    storage.setItem(MODEL_STORAGE, value);
  }, []);

  return { model, saveModel };
}
