import { GoogleGenAI } from "@google/genai";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

interface ServerlessRequest {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
  body?: Record<string, unknown>;
}

interface ServerlessResponse {
  status: (code: number) => ServerlessResponse;
  setHeader: (name: string, value: string) => void;
  json: (payload: unknown) => void;
  send: (body: unknown) => void;
}

const ALLOWED_VOICES = new Set(["Puck", "Charon", "Kore", "Fenrir", "Zephyr"]);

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

const memoryCache = new Map<
  string,
  { audioBase64: string; mimeType: "audio/wav" | "audio/mpeg" }
>();

function readQueryString(
  query: Record<string, string | string[] | undefined> | undefined,
  key: string
): string {
  const val = query?.[key];
  if (Array.isArray(val)) return val[0] ?? "";
  return val ?? "";
}

function getGeminiClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY?.trim() ?? "";
  if (!key || key === "MY_GEMINI_API_KEY" || key.startsWith("PLACEHOLDER")) {
    return null;
  }
  return new GoogleGenAI({
    apiKey: key,
    apiVersion: "v1beta",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function synthesizeEdgeNeuralMp3(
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
  const buf = Buffer.concat(chunks);
  if (buf.length === 0) {
    throw new Error("Empty Edge Neural audio stream");
  }
  return buf.toString("base64");
}

async function generateAmericanSpeech(
  rawText: string,
  requestedVoice: string,
  requestedStyle: string
): Promise<{
  audioBase64: string;
  mimeType: "audio/wav" | "audio/mpeg";
  cached: boolean;
}> {
  const text = rawText.trim().slice(0, 500);
  const voiceName = ALLOWED_VOICES.has(requestedVoice)
    ? requestedVoice
    : "Kore";
  const style =
    requestedStyle.trim().length > 0
      ? requestedStyle.trim().slice(0, 120)
      : "Warm, clear, cheerful American English teacher speaking with a natural General American accent to children";

  const cacheKey = `${voiceName}::${style}::${text}`;
  const cached = memoryCache.get(cacheKey);
  if (cached) {
    return { ...cached, cached: true };
  }

  const ai = getGeminiClient();
  if (ai) {
    for (const model of GEMINI_TTS_MODELS) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: [
            {
              role: "user",
              parts: [
                {
                  text,
                  speechMetadata: { style },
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
          const entry = {
            audioBase64: base64Audio,
            mimeType: "audio/wav" as const,
          };
          memoryCache.set(cacheKey, entry);
          return { ...entry, cached: false };
        }
      } catch {
        // Fallback to next model or Edge Neural
      }
    }
  }

  const mp3Base64 = await synthesizeEdgeNeuralMp3(text, voiceName);
  const entry = {
    audioBase64: mp3Base64,
    mimeType: "audio/mpeg" as const,
  };
  memoryCache.set(cacheKey, entry);
  return { ...entry, cached: false };
}

export default async function handler(
  req: ServerlessRequest,
  res: ServerlessResponse
): Promise<void> {
  if (req.method === "GET") {
    const text = readQueryString(req.query, "text");
    const voiceName = readQueryString(req.query, "voiceName") || "Kore";
    const style = readQueryString(req.query, "style");

    if (!text.trim()) {
      res.status(400).json({ error: "Text is required" });
      return;
    }

    try {
      const result = await generateAmericanSpeech(text, voiceName, style);
      const audioBuffer = Buffer.from(result.audioBase64, "base64");
      res.setHeader("Content-Type", result.mimeType);
      res.setHeader(
        "Cache-Control",
        "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400"
      );
      res.status(200).send(audioBuffer);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to generate speech";
      res.status(500).json({ error: message });
    }
    return;
  }

  if (req.method === "POST") {
    const body = req.body ?? {};
    const text = typeof body.text === "string" ? body.text : "";
    const voiceName =
      typeof body.voiceName === "string" ? body.voiceName : "Kore";
    const style = typeof body.style === "string" ? body.style : "";

    if (!text.trim()) {
      res.status(400).json({ error: "Text is required" });
      return;
    }

    try {
      const result = await generateAmericanSpeech(text, voiceName, style);
      res.status(200).json({
        audioBase64: result.audioBase64,
        mimeType: result.mimeType,
        cached: result.cached,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to generate speech";
      res.status(500).json({ error: message });
    }
    return;
  }

  res.setHeader("Allow", "GET, POST");
  res.status(405).json({ error: "Method not allowed" });
}
