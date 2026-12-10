import { cn } from "cn"
import { CircleCheckIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import type { Tier, Volume } from "@/volumes/model"

const TIER_COLORS: Record<Tier, string> = {
  Major: "bg-tier-major-surface text-tier-major",
  Significant: "bg-tier-significant-surface text-tier-significant",
  Moderate: "bg-tier-moderate-surface text-tier-moderate",
  Minor: "bg-tier-minor-surface text-tier-minor",
}

export function TierBadge({ tier }: { tier: Tier }) {
  return (
    <Badge
      className={cn(
        "h-[22px] rounded-lg px-2 text-xs font-semibold",
        TIER_COLORS[tier]
      )}
    >
      {tier}
    </Badge>
  )
}

export function ReviewStatus({ reviewed }: { reviewed: boolean }) {
  return reviewed ? (
    <span className="inline-flex items-center gap-1.5 text-reviewed">
      <CircleCheckIcon aria-hidden="true" className="size-4" />
      Reviewed
    </span>
  ) : (
    <span className="text-muted-foreground">Needs review</span>
  )
}

export const volumeName = (volume: Volume) => volume.name ?? "Unnamed volume"
