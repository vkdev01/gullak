/** Browser calls to Sarvam with the visitor's own key; Gullak has no server in between. */
export const KEY_STORAGE = "gullak.sarvam_key";
const BASE = "https://api.sarvam.ai";

export const LANGUAGES = [
  { code: "en-IN", name: "English" },
  { code: "hi-IN", name: "हिन्दी" },
  { code: "bn-IN", name: "বাংলা" },
  { code: "ta-IN", name: "தமிழ்" },
  { code: "te-IN", name: "తెలుగు" },
  { code: "mr-IN", name: "मराठी" },
  { code: "gu-IN", name: "ગુજરાતી" },
  { code: "kn-IN", name: "ಕನ್ನಡ" },
  { code: "ml-IN", name: "മലയാളം" },
  { code: "pa-IN", name: "ਪੰਜਾਬੀ" },
  { code: "od-IN", name: "ଓଡ଼ିଆ" },
];

export class SarvamError extends Error {}

export const CHAT_MODELS = [
  { id: "sarvam-105b-conversations", name: "Fast", hint: "Sarvam 105B Conversations, quick replies" },
  { id: "sarvam-105b", name: "Deep", hint: "Sarvam 105B with reasoning, slower and more thorough" },
];
export const MODEL_STORAGE = "gullak.chat_model";

/** Reasoning tokens count against max_tokens, so the thinking model gets a bigger budget. */
export const modelOptions = (model: string) =>
  model === "sarvam-105b"
    ? { model, reasoning_effort: "low", max_tokens: 6000 }
    : { model: CHAT_MODELS[0].id, max_tokens: 2000 };

export type ToolCall = { id: string; type: "function"; function: { name: string; arguments: string } };
export type ChatMessage = {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
};

async function post<T>(apiKey: string, path: string, body: object | FormData): Promise<T> {
  const form = body instanceof FormData;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 120_000);
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method: "POST",
      headers: { "api-subscription-key": apiKey, ...(form ? {} : { "Content-Type": "application/json" }) },
      body: form ? body : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch {
    throw new SarvamError("Could not reach Sarvam. Check your connection and try again.");
  } finally {
    clearTimeout(timer);
  }
  if (res.status === 401 || res.status === 403) throw new SarvamError("Sarvam rejected the API key.");
  if (res.status === 402) throw new SarvamError("Out of Sarvam credits.");
  if (res.status === 429) throw new SarvamError("Sarvam is rate-limiting requests. Wait a moment and try again.");
  if (!res.ok) throw new SarvamError(`Sarvam error ${res.status}. Try again.`);
  return (await res.json()) as T;
}

export async function chat(
  apiKey: string,
  messages: ChatMessage[],
  options: Record<string, unknown> = {},
): Promise<{ content: string | null; tool_calls?: ToolCall[] | null }> {
  const json = await post<{ choices?: { message: { content: string | null; tool_calls?: ToolCall[] | null } }[] }>(
    apiKey,
    "/v1/chat/completions",
    { model: "sarvam-105b-conversations", temperature: 0.2, max_tokens: 1500, messages, ...options },
  );
  const message = json.choices?.[0]?.message;
  if (!message) throw new SarvamError("Sarvam sent back no answer. Try again.");
  return message;
}

/** A recorded clip: a browser Blob, or the { uri, name, type } descriptor React Native uploads. */
export type AudioClip = Blob | { uri: string; name: string; type: string };

/** Saaras. REST accepts clips up to 30 seconds. */
export async function transcribe(apiKey: string, audio: AudioClip, mode: "transcribe" | "codemix"): Promise<string> {
  const form = new FormData();
  if (typeof Blob !== "undefined" && audio instanceof Blob) {
    const extension = audio.type.split("/")[1] || "webm";
    form.append("file", audio, `clip.${extension}`);
  } else {
    // React Native's FormData streams the file from its uri.
    form.append("file", audio as unknown as Blob);
  }
  form.append("model", "saaras:v4");
  form.append("mode", mode);
  form.append("language_code", "unknown");
  const json = await post<{ transcript: string }>(apiKey, "/speech-to-text", form);
  const text = json.transcript?.trim();
  if (!text) throw new SarvamError("Did not catch that. Try again a little closer to the mic.");
  return text;
}

/** Bulbul reads at most 2,500 characters; returns a playable data URL. */
export async function speak(apiKey: string, text: string, language: string): Promise<string> {
  const json = await post<{ audios?: string[] }>(apiKey, "/text-to-speech", {
    text: text.slice(0, 2500),
    language_code: language,
    model: "bulbul:v3",
  });
  if (!json.audios?.[0]) throw new SarvamError("Sarvam returned no audio.");
  return `data:audio/wav;base64,${json.audios[0]}`;
}

export async function identify(
  apiKey: string,
  text: string,
): Promise<{ language_code: string | null; script_code: string | null }> {
  return post(apiKey, "/text-lid", { input: text.slice(0, 1000) });
}

/** The language to read a text in, limited to the ones Bulbul speaks. */
export async function spokenLanguage(apiKey: string, text: string): Promise<string> {
  const { language_code } = await identify(apiKey, text);
  return LANGUAGES.some((l) => l.code === language_code) ? (language_code as string) : "en-IN";
}

export async function translate(apiKey: string, input: string, target: string): Promise<string> {
  if (target === "en-IN") return input;
  const json = await post<{ translated_text: string }>(apiKey, "/translate", {
    input,
    source_language_code: "en-IN",
    target_language_code: target,
    model: "mayura:v1",
    mode: "classic-colloquial",
  });
  return json.translated_text;
}
