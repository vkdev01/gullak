"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { listen } from "@/lib/record";
import { speak, spokenLanguage, transcribe } from "@/lib/sarvam/client";

export type VoiceState = "off" | "listening" | "thinking" | "speaking" | "confirm";

export type Spoken = { text: string; waiting: boolean };

function play(url: string, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const audio = new Audio(url);
    const end = () => {
      audio.pause();
      resolve();
    };
    audio.onended = end;
    audio.onerror = end;
    signal.addEventListener("abort", end);
    audio.play().catch(end);
  });
}

/**
 * Hands-free loop: listen, answer aloud, listen again. It stops at any change
 * waiting for approval, because money is never moved on a misheard word.
 */
export function useVoiceMode(
  apiKey: string,
  ask: (heard: string) => Promise<Spoken | undefined>,
  onError: (message: string) => void,
) {
  const [state, setState] = useState<VoiceState>("off");
  const abort = useRef<AbortController | null>(null);
  const latest = useRef({ ask, onError });
  latest.current = { ask, onError };

  const stop = useCallback(() => {
    abort.current?.abort();
    abort.current = null;
    setState("off");
  }, []);

  useEffect(() => stop, [stop]);

  async function say(text: string, signal: AbortSignal) {
    const plain = text.replace(/\*\*/g, "");
    if (!plain) return;
    setState("speaking");
    const url = await speak(apiKey, plain, await spokenLanguage(apiKey, plain));
    if (!signal.aborted) await play(url, signal);
  }

  async function run(first?: Spoken) {
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    const { signal } = controller;
    try {
      let reply = first;
      while (!signal.aborted) {
        if (reply) {
          await say(reply.waiting ? `${reply.text} Please tap confirm on screen.` : reply.text, signal);
          if (signal.aborted) return;
          if (reply.waiting) return setState("confirm");
        }
        setState("listening");
        const clip = await (await listen(signal)).clip;
        if (signal.aborted) return;
        if (!clip) return stop();
        setState("thinking");
        const heard = await transcribe(apiKey, clip, "codemix");
        if (signal.aborted) return;
        reply = await latest.current.ask(heard);
        if (!reply) return stop();
      }
    } catch (e) {
      if (signal.aborted) return;
      latest.current.onError((e as Error).message);
      stop();
    }
  }

  return { state, start: () => void run(), resume: (reply: Spoken) => void run(reply), stop };
}
