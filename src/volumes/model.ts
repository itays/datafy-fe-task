// Shared by the server and the client. No framework imports.

export const TIERS = ["Major", "Significant", "Moderate", "Minor"] as const
export type Tier = (typeof TIERS)[number]

export const REVIEW_NOTE_MAX_LENGTH = 500

export type Evidence = { title: string; detail: string }

export type Volume = {
  id: string
  name: string | null
  region: string
  tier: Tier
  findingSummary: string
  owner: string | null
  /** ISO-8601 UTC timestamp. */
  lastAttached: string | null
  volumeType: string
  sizeGiB: number
  state: string
  monthlyCostUsd: number
  estimatedMonthlySavingsUsd: number
  evidence: Evidence[]
  reviewed: boolean
  reviewNote: string | null
}

/** Counts over every volume. A tier filter never changes them. */
export type VolumeTotals = { volumes: number; needingReview: number }

export type VolumeListResponse = { volumes: Volume[]; totals: VolumeTotals }
export type ReviewResponse = { volume: Volume }

export type ApiErrorCode =
  | "invalid_tier"
  | "invalid_body"
  | "invalid_note"
  | "volume_not_found"
  | "already_reviewed"
  | "load_failed"
  | "save_failed"

export type ApiError = { error: { code: ApiErrorCode; message: string } }
