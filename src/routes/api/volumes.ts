import { createFileRoute } from "@tanstack/react-router"
import { json, jsonError, simulation } from "@/server/http"
import { listVolumes } from "@/server/volume-store"
import { filterByTier, parseTierParam, totals } from "@/volumes/domain"
import type { VolumeListResponse } from "@/volumes/model"

export const Route = createFileRoute("/api/volumes")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        await simulation.delay()
        const tierParam = parseTierParam(
          new URL(request.url).searchParams.get("tier")
        )
        if (!tierParam.ok) {
          return jsonError(400, "invalid_tier", tierParam.message)
        }
        if (simulation.loadFails()) {
          return jsonError(503, "load_failed", "Volumes couldn't be loaded.")
        }
        const volumes = listVolumes()
        return json({
          volumes: filterByTier(volumes, tierParam.tier),
          totals: totals(volumes),
        } satisfies VolumeListResponse)
      },
    },
  },
})
