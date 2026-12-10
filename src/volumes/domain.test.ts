import { describe, expect, it } from "vitest"
import fixture from "@/server/fixtures/volumes.json"
import {
  applyReview,
  filterByTier,
  parseReviewNote,
  parseTierParam,
  totals,
} from "./domain"
import type { Volume } from "./model"

const volumes = fixture as Volume[]
const ids = (list: Volume[]) => list.map((volume) => volume.id)

describe("parseTierParam", () => {
  it.each([null, "", "all"])("treats %j as every tier", (raw) => {
    expect(parseTierParam(raw)).toEqual({ ok: true, tier: undefined })
  })

  it("accepts a known tier", () => {
    expect(parseTierParam("Moderate")).toEqual({ ok: true, tier: "Moderate" })
  })

  it.each(["Bogus", "major", "All"])("rejects %j", (raw) => {
    expect(parseTierParam(raw).ok).toBe(false)
  })
})

describe("filterByTier", () => {
  it("returns every volume in fixture order without a tier", () => {
    expect(ids(filterByTier(volumes, undefined))).toEqual(ids(volumes))
  })

  it.each([
    ["Major", ["vol-001", "vol-002", "vol-003"]],
    ["Significant", ["vol-004", "vol-005", "vol-006", "vol-007"]],
    ["Moderate", ["vol-008", "vol-009", "vol-010"]],
    ["Minor", ["vol-011", "vol-012"]],
  ] as const)("keeps fixture order for %s", (tier, expected) => {
    expect(ids(filterByTier(volumes, tier))).toEqual(expected)
  })
})

describe("totals", () => {
  it("counts all volumes and those needing review", () => {
    expect(totals(volumes)).toEqual({ volumes: 12, needingReview: 10 })
  })

  it("is zero for an empty list", () => {
    expect(totals([])).toEqual({ volumes: 0, needingReview: 0 })
  })
})

describe("parseReviewNote", () => {
  it("trims the note", () => {
    expect(parseReviewNote({ note: "  safe to delete \n" })).toEqual({
      ok: true,
      note: "safe to delete",
    })
  })

  it("accepts 500 characters after trimming", () => {
    const note = "a".repeat(500)
    expect(parseReviewNote({ note: `  ${note}  ` })).toEqual({ ok: true, note })
  })

  it.each([
    ["a missing note", {}],
    ["a null note", { note: null }],
    ["a non-object body", "note"],
    ["a null body", null],
    ["a number", { note: 42 }],
    ["an array", { note: ["text"] }],
    ["an empty note", { note: "" }],
    ["a blank note", { note: " \n\t " }],
    ["501 characters", { note: "a".repeat(501) }],
  ])("rejects %s", (_, body) => {
    expect(parseReviewNote(body).ok).toBe(false)
  })
})

describe("applyReview", () => {
  const unreviewed = volumes[0]

  it("changes only the review fields", () => {
    const result = applyReview(unreviewed, "checked")
    expect(result).toEqual({
      ok: true,
      volume: { ...unreviewed, reviewed: true, reviewNote: "checked" },
    })
    expect(unreviewed.reviewed).toBe(false)
  })

  it("refuses a second review", () => {
    const reviewed = { ...unreviewed, reviewed: true, reviewNote: "first" }
    expect(applyReview(reviewed, "second")).toEqual({
      ok: false,
      code: "already_reviewed",
    })
  })
})
