import { describe, expect, it } from "vitest"
import { formatGiB, formatUsd, formatUtcDate } from "./format"

describe("formatUsd", () => {
  it.each([
    [1480, "$1,480"],
    [10, "$10"],
    [368.4, "$368"],
    [9.99, "$9.99"],
    [0.64, "$0.64"],
    [0.6, "$0.60"],
    [0, "$0.00"],
  ])("formats %d as %s", (amount, expected) => {
    expect(formatUsd(amount)).toBe(expected)
  })
})

describe("formatGiB", () => {
  it("adds thousands separators", () => {
    expect(formatGiB(2048)).toBe("2,048 GiB")
    expect(formatGiB(100)).toBe("100 GiB")
  })
})

describe("formatUtcDate", () => {
  it("formats the UTC calendar date", () => {
    expect(formatUtcDate("2026-02-11T07:30:00Z")).toBe("11 Feb 2026")
  })

  it("uses the UTC day near midnight, not the local one", () => {
    expect(formatUtcDate("2026-02-10T23:59:00Z")).toBe("10 Feb 2026")
    expect(formatUtcDate("2026-02-11T00:01:00-05:00")).toBe("11 Feb 2026")
  })
})
