import { synthesizeGeminiSpeech, TtsHttpError } from "./_ttsCore";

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

function readQueryString(
  query: Record<string, string | string[] | undefined> | undefined,
  key: string
): string {
  const val = query?.[key];
  if (Array.isArray(val)) return val[0] ?? "";
  return val ?? "";
}

export default async function handler(
  req: ServerlessRequest,
  res: ServerlessResponse
): Promise<void> {
  if (req.method === "GET") {
    const text = readQueryString(req.query, "text");
    const voiceName = readQueryString(req.query, "voiceName") || "Kore";
    const style = readQueryString(req.query, "style");

    try {
      const result = await synthesizeGeminiSpeech({ text, voiceName, style });
      const wavBuffer = Buffer.from(result.audioBase64, "base64");
      res.setHeader("Content-Type", "audio/wav");
      res.setHeader(
        "Cache-Control",
        "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400"
      );
      res.status(200).send(wavBuffer);
    } catch (error) {
      if (error instanceof TtsHttpError) {
        res.status(error.statusCode).json({
          error: error.message,
          code: error.code,
        });
        return;
      }
      res.status(500).json({ error: "Failed to generate speech" });
    }
    return;
  }

  if (req.method === "POST") {
    const body = req.body ?? {};
    const text = typeof body.text === "string" ? body.text : "";
    const voiceName =
      typeof body.voiceName === "string" ? body.voiceName : "Kore";
    const style = typeof body.style === "string" ? body.style : "";

    try {
      const result = await synthesizeGeminiSpeech({ text, voiceName, style });
      res.status(200).json({
        audioBase64: result.audioBase64,
        mimeType: result.mimeType,
        cached: result.cached,
      });
    } catch (error) {
      if (error instanceof TtsHttpError) {
        res.status(error.statusCode).json({
          error: error.message,
          code: error.code,
        });
        return;
      }
      res.status(500).json({ error: "Failed to generate speech" });
    }
    return;
  }

  res.setHeader("Allow", "GET, POST");
  res.status(405).json({ error: "Method not allowed" });
}
