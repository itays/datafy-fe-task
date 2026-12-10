import type { ApiError, ApiErrorCode } from "@/volumes/model"

export function json(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  })
}

export function jsonError(
  status: number,
  code: ApiErrorCode,
  message: string
): Response {
  return json({ error: { code, message } } satisfies ApiError, status)
}

// Server-only switches for demonstrating request states. See README.
export const simulation = {
  async delay(): Promise<void> {
    const ms = Number(process.env.SIMULATE_LATENCY_MS ?? 0)
    if (ms > 0) await new Promise((resolve) => setTimeout(resolve, ms))
  },
  loadFails: () => process.env.SIMULATE_LOAD_ERROR === "1",
  saveFails: () => process.env.SIMULATE_SAVE_ERROR === "1",
}
