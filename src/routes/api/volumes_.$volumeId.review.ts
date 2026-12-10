import { createFileRoute } from "@tanstack/react-router"
import { json, jsonError, simulation } from "@/server/http"
import { reviewVolume } from "@/server/volume-store"
import { parseReviewNote } from "@/volumes/domain"
import type { ReviewResponse } from "@/volumes/model"

export const Route = createFileRoute("/api/volumes_/$volumeId/review")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        await simulation.delay()
        const body: unknown = await request.json().catch(() => undefined)
        if (typeof body !== "object" || body === null || Array.isArray(body)) {
          return jsonError(
            400,
            "invalid_body",
            'Send a JSON object like {"note": "..."}.'
          )
        }
        const note = parseReviewNote(body)
        if (!note.ok) return jsonError(400, "invalid_note", note.message)
        if (simulation.saveFails()) {
          return jsonError(503, "save_failed", "The review wasn't saved.")
        }
        const result = reviewVolume(params.volumeId, note.note)
        if (result.ok) {
          return json({ volume: result.volume } satisfies ReviewResponse)
        }
        return result.code === "volume_not_found"
          ? jsonError(404, "volume_not_found", "No volume has this ID.")
          : jsonError(
              409,
              "already_reviewed",
              "This volume has already been reviewed."
            )
      },
    },
  },
})
