import {
  REVIEW_NOTE_MAX_LENGTH,
  TIERS,
  type Tier,
  type Volume,
  type VolumeTotals,
} from "./model"

type Result<T, E> = ({ ok: true } & T) | ({ ok: false } & E)

/** Reads the `tier` query parameter. Missing or "all" means every tier. */
export function parseTierParam(
  raw: string | null
): Result<{ tier: Tier | undefined }, { message: string }> {
  if (raw === null || raw === "" || raw === "all") {
    return { ok: true, tier: undefined }
  }
  const tier = TIERS.find((candidate) => candidate === raw)
  if (tier === undefined) {
    return {
      ok: false,
      message: `Unknown savings tier "${raw}". Use one of: ${TIERS.join(", ")}.`,
    }
  }
  return { ok: true, tier }
}

/** Keeps the input order, which is the fixture order. */
export function filterByTier(
  volumes: readonly Volume[],
  tier: Tier | undefined
): Volume[] {
  return tier === undefined
    ? [...volumes]
    : volumes.filter((volume) => volume.tier === tier)
}

export function totals(volumes: readonly Volume[]): VolumeTotals {
  return {
    volumes: volumes.length,
    needingReview: volumes.filter((volume) => !volume.reviewed).length,
  }
}

/** Validates the `note` field of a review request body. */
export function parseReviewNote(
  body: unknown
): Result<{ note: string }, { message: string }> {
  const note =
    typeof body === "object" && body !== null && "note" in body
      ? body.note
      : undefined
  if (note === undefined || note === null) {
    return { ok: false, message: "A review note is required." }
  }
  if (typeof note !== "string") {
    return { ok: false, message: "The review note must be text." }
  }
  const trimmed = note.trim()
  if (trimmed.length === 0) {
    return { ok: false, message: "Enter a review note before saving." }
  }
  if (trimmed.length > REVIEW_NOTE_MAX_LENGTH) {
    return {
      ok: false,
      message: `Keep the review note to ${REVIEW_NOTE_MAX_LENGTH} characters or fewer.`,
    }
  }
  return { ok: true, note: trimmed }
}

/** Records a review. Changes only `reviewed` and `reviewNote`. */
export function applyReview(
  volume: Volume,
  note: string
): Result<{ volume: Volume }, { code: "already_reviewed" }> {
  if (volume.reviewed) return { ok: false, code: "already_reviewed" }
  return { ok: true, volume: { ...volume, reviewed: true, reviewNote: note } }
}
