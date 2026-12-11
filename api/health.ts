import { isTtsConfigured } from "./_ttsCore";

interface ServerlessResponse {
  status: (code: number) => ServerlessResponse;
  json: (payload: unknown) => void;
}

export default function handler(
  _req: unknown,
  res: ServerlessResponse
): void {
  res.status(200).json({ ok: true, ttsAvailable: isTtsConfigured() });
}
