import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import {
  isTtsConfigured,
  synthesizeGeminiSpeech,
  TtsHttpError,
} from "./api/_ttsCore";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, ttsAvailable: isTtsConfigured() });
  });

  app.get("/api/tts/status", (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json({ available: isTtsConfigured() });
  });

  app.get("/api/tts", async (req, res) => {
    const text = typeof req.query.text === "string" ? req.query.text : "";
    const voiceName =
      typeof req.query.voiceName === "string" ? req.query.voiceName : "Kore";
    const style = typeof req.query.style === "string" ? req.query.style : "";

    try {
      const result = await synthesizeGeminiSpeech({ text, voiceName, style });
      const audioBuffer = Buffer.from(result.audioBase64, "base64");
      res.setHeader("Content-Type", result.mimeType);
      res.setHeader(
        "Cache-Control",
        "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400"
      );
      res.status(200).send(audioBuffer);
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
  });

  app.post("/api/tts", async (req, res) => {
    const text = typeof req.body?.text === "string" ? req.body.text : "";
    const voiceName =
      typeof req.body?.voiceName === "string" ? req.body.voiceName : "Kore";
    const style = typeof req.body?.style === "string" ? req.body.style : "";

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
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*path}", (_req, res) => {
      const indexHtml = path.join(distDir, "index.html");
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send("Build output not found. Run npm run build first.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Sky Explorers server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Server failed to start:", err);
  process.exit(1);
});
