import { GoogleGenAI } from "@google/genai";

export const ALLOWED_VOICES = new Set([
  "Puck",
  "Charon",
  "Kore",
  "Fenrir",
  "Zephyr",
]);

const TTS_MODELS = [
  "gemini-3.8-flash-lite-tts",
  "gemini-3.8-flash-tts",
] as const;

const ttsCache = new Map<string, string>();
const MAX_CACHE_ENTRIES = 160;

function getApiKey(): string {
  const raw = process.env.GEMINI_API_KEY?.trim() ?? "";
  if (
    raw.length === 0 ||
    raw === "MY_GEMINI_API_KEY" ||
    raw.startsWith("PLACEHOLDER")
  ) {
    return "";
  }
  return raw;
}

let cachedAiKey = "";
let cachedTtsAi: GoogleGenAI | null = null;

export function getTtsClient(): GoogleGenAI | null {
  const key = getApiKey();
  if (!key) return null;
  if (cachedTtsAi && cachedAiKey === key) {
    return cachedTtsAi;
  }
  cachedAiKey = key;
  cachedTtsAi = new GoogleGenAI({
    apiKey: key,
    apiVersion: "v1beta",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
  return cachedTtsAi;
}

export function isTtsConfigured(): boolean {
  return Boolean(getTtsClient());
}

function setCacheEntry(key: string, value: string): void {
  if (ttsCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = ttsCache.keys().next().value;
    if (oldestKey !== undefined) {
      ttsCache.delete(oldestKey);
    }
  }
  ttsCache.set(key, value);
}

export interface TtsSynthesisInput {
  text: string;
  voiceName?: string;
  style?: string;
}

export interface TtsSynthesisResult {
  audioBase64: string;
  mimeType: "audio/wav";
  cached: boolean;
  model: string;
}

export class TtsHttpError extends Error {
  public readonly statusCode: number;
  public readonly code?: string;

  constructor(statusCode: number, message: string, code?: string) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

export async function synthesizeGeminiSpeech(
  input: TtsSynthesisInput
): Promise<TtsSynthesisResult> {
  const rawText = input.text.trim();
  if (!rawText) {
    throw new TtsHttpError(400, "Text is required", "INVALID_TEXT");
  }

  const text = rawText.slice(0, 500);
  const requestedVoice = input.voiceName ?? "Kore";
  const voiceName = ALLOWED_VOICES.has(requestedVoice)
    ? requestedVoice
    : "Kore";
  const style =
    input.style && input.style.trim().length > 0
      ? input.style.trim().slice(0, 120)
      : "Warm, clear, cheerful American English teacher speaking with a natural General American accent to children";

  const ttsAi = getTtsClient();
  if (!ttsAi) {
    throw new TtsHttpError(
      503,
      "Gemini TTS is not configured on this server.",
      "NO_API_KEY"
    );
  }

  const cacheKey = `${voiceName}::${style}::${text}`;
  const cached = ttsCache.get(cacheKey);
  if (cached) {
    return {
      audioBase64: cached,
      mimeType: "audio/wav",
      cached: true,
      model: "cache",
    };
  }

  let lastError: unknown = null;

  for (const model of TTS_MODELS) {
    try {
      const response = await ttsAi.models.generateContent({
        model,
        contents: [
          {
            role: "user",
            parts: [
              {
                text,
                speechMetadata: {
                  style,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

      if (!base64Audio) {
        lastError = new Error(`No audio returned by ${model}`);
        continue;
      }

      setCacheEntry(cacheKey, base64Audio);
      return {
        audioBase64: base64Audio,
        mimeType: "audio/wav",
        cached: false,
        model,
      };
    } catch (error) {
      lastError = error;
    }
  }

  const message =
    lastError instanceof Error ? lastError.message : "Failed to generate speech";
  const isQuota =
    /429|RESOURCE_EXHAUSTED|quota/i.test(message);
  throw new TtsHttpError(
    isQuota ? 429 : 500,
    message,
    isQuota ? "QUOTA_EXCEEDED" : "TTS_FAILED"
  );
}
