import { isTtsConfigured } from "../_ttsCore";

interface ServerlessResponse {
  status: (code: number) => ServerlessResponse;
  setHeader: (name: string, value: string) => void;
  json: (payload: unknown) => void;
}

export default function handler(
  _req: unknown,
  res: ServerlessResponse
): void {
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({ available: isTtsConfigured() });
}
