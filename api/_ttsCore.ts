import { GoogleGenAI } from "@google/genai";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

export const ALLOWED_VOICES = new Set([
  "Puck",
  "Charon",
  "Kore",
  "Fenrir",
  "Zephyr",
]);

const EDGE_US_VOICE_MAP: Record<string, string> = {
  Kore: "en-US-AvaMultilingualNeural",
  Puck: "en-US-AndrewNeural",
  Zephyr: "en-US-BrianNeural",
  Fenrir: "en-US-GuyNeural",
  Charon: "en-US-ChristopherNeural",
};

const GEMINI_TTS_MODELS = [
  "gemini-3.8-flash-lite-tts",
  "gemini-3.8-flash-tts",
] as const;

const ttsCache = new Map<
  string,
  { audioBase64: string; mimeType: "audio/wav" | "audio/mpeg" }
>();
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
  // Always true because Edge Neural American TTS works even without GEMINI_API_KEY
  return true;
}

function setCacheEntry(
  key: string,
  value: { audioBase64: string; mimeType: "audio/wav" | "audio/mpeg" }
): void {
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
  mimeType: "audio/wav" | "audio/mpeg";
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

async function synthesizeEdgeNeuralSpeech(
  text: string,
  voiceName: string
): Promise<string> {
  const edgeVoice =
    EDGE_US_VOICE_MAP[voiceName] ?? "en-US-AvaMultilingualNeural";
  const tts = new MsEdgeTTS();
  await tts.setMetadata(
    edgeVoice,
    OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3
  );
  const { audioStream } = tts.toStream(text);
  const chunks: Buffer[] = [];
  for await (const chunk of audioStream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const combined = Buffer.concat(chunks);
  if (combined.length === 0) {
    throw new Error("Empty Edge Neural audio stream");
  }
  return combined.toString("base64");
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

  const cacheKey = `${voiceName}::${style}::${text}`;
  const cached = ttsCache.get(cacheKey);
  if (cached) {
    return {
      audioBase64: cached.audioBase64,
      mimeType: cached.mimeType,
      cached: true,
      model: "cache",
    };
  }

  const ttsAi = getTtsClient();
  if (ttsAi) {
    for (const model of GEMINI_TTS_MODELS) {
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

        if (base64Audio) {
          setCacheEntry(cacheKey, {
            audioBase64: base64Audio,
            mimeType: "audio/wav",
          });
          return {
            audioBase64: base64Audio,
            mimeType: "audio/wav",
            cached: false,
            model,
          };
        }
      } catch {
        // Fall through to next Gemini TTS model or Edge Neural American TTS
      }
    }
  }

  // Zero-key / quota-proof American Neural Native Speaker synthesis
  try {
    const mp3Base64 = await synthesizeEdgeNeuralSpeech(text, voiceName);
    setCacheEntry(cacheKey, {
      audioBase64: mp3Base64,
      mimeType: "audio/mpeg",
    });
    return {
      audioBase64: mp3Base64,
      mimeType: "audio/mpeg",
      cached: false,
      model: "msedge-us-neural",
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to generate speech";
    throw new TtsHttpError(500, message, "TTS_FAILED");
  }
}
