const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
]

const wholeDollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
})
const cents = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})
const integer = new Intl.NumberFormat("en-US")

/** No decimals from $10 up, two decimals below: `$1,480`, `$0.64`. */
export function formatUsd(amount: number): string {
  return amount >= 10 ? wholeDollars.format(amount) : cents.format(amount)
}

export function formatGiB(size: number): string {
  return `${integer.format(size)} GiB`
}

/** The UTC calendar date, e.g. `11 Feb 2026`. */
export function formatUtcDate(iso: string): string {
  const date = new Date(iso)
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`
}
