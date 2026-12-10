import { z } from "zod"
import { applyReview } from "@/volumes/domain"
import { TIERS, type Volume } from "@/volumes/model"
import fixture from "./fixtures/volumes.json"

const VolumeSchema = z.object({
  id: z.string(),
  name: z.string().nullable(),
  region: z.string(),
  tier: z.enum(TIERS),
  findingSummary: z.string(),
  owner: z.string().nullable(),
  lastAttached: z.iso.datetime().nullable(),
  volumeType: z.string(),
  sizeGiB: z.number(),
  state: z.string(),
  monthlyCostUsd: z.number(),
  estimatedMonthlySavingsUsd: z.number(),
  evidence: z.array(z.object({ title: z.string(), detail: z.string() })),
  reviewed: z.boolean(),
  reviewNote: z.string().nullable(),
}) satisfies z.ZodType<Volume>

type Store = { volumes: Volume[] }

// Kept on globalThis so Vite dev module reloads do not wipe saved reviews.
const STORE_KEY = Symbol.for("datafy.volume-store")
const registry = globalThis as { [STORE_KEY]?: Store }

function seed(): Volume[] {
  if (process.env.VOLUMES_FIXTURE === "empty") return []
  // Parsing builds fresh objects, so writes never touch the imported fixture.
  return z.array(VolumeSchema).parse(fixture)
}

function store(): Store {
  registry[STORE_KEY] ??= { volumes: seed() }
  return registry[STORE_KEY]
}

/** Every volume in fixture order. */
export function listVolumes(): readonly Volume[] {
  return store().volumes
}

/**
 * Reviews a volume. The lookup, check, and write run without an await, so
 * two concurrent requests cannot both review the same volume.
 */
export function reviewVolume(
  id: string,
  note: string
):
  | { ok: true; volume: Volume }
  | { ok: false; code: "volume_not_found" | "already_reviewed" } {
  const { volumes } = store()
  const index = volumes.findIndex((volume) => volume.id === id)
  if (index === -1) return { ok: false, code: "volume_not_found" }
  const result = applyReview(volumes[index], note)
  if (!result.ok) return result
  volumes[index] = result.volume
  return result
}
