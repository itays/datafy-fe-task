import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { useRef, useState } from "react"
import { z } from "zod"
import { AppShell } from "@/components/app-shell"
import { VolumeDrawer } from "@/components/volumes/volume-drawer"
import { type TableState, VolumeTable } from "@/components/volumes/volume-table"
import { fetchVolumes, volumesKey } from "@/volumes/api-client"
import { parseTierParam } from "@/volumes/domain"
import { TIERS, type VolumeTotals } from "@/volumes/model"

// The URL owns the filter, so a refresh keeps it. A bad value falls back to All.
const searchSchema = z.object({
  tier: z.enum(TIERS).optional().catch(undefined),
})

export const Route = createFileRoute("/")({
  validateSearch: searchSchema,
  component: WasteReviewPage,
})

function WasteReviewPage() {
  const { tier } = Route.useSearch()
  const navigate = Route.useNavigate()
  const list = useQuery({
    queryKey: volumesKey(tier),
    queryFn: () => fetchVolumes(tier),
    placeholderData: keepPreviousData,
    // The error state has its own Retry button, so fail fast.
    retry: false,
  })

  // `open` is separate from the id so the drawer keeps its content while it
  // animates closed.
  const [drawer, setDrawer] = useState<{ volumeId: string; open: boolean }>()
  const opener = useRef<HTMLElement | null>(null)

  const data = list.data
  const tableState: TableState = data
    ? {
        kind: "ready",
        volumes: data.volumes,
        hasAnyVolume: data.totals.volumes > 0,
        busy: list.isPlaceholderData,
      }
    : list.isError
      ? { kind: "error", retrying: list.isFetching }
      : { kind: "loading" }

  return (
    <AppShell>
      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pt-9 pb-5 md:px-[34px]">
        <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
          Cost optimization
        </p>
        <h1 className="mt-3 text-[29px] leading-tight font-semibold tracking-tight">
          Storage volume waste review
        </h1>
        <p className="mt-1.5 text-[15px] text-muted-foreground">
          Understand the waste. Inspect the evidence. Record your review.
        </p>
        <GlobalCounts totals={data?.totals} />

        <VolumeTable
          state={tableState}
          tier={tier}
          onTierChange={(value) => {
            const parsed = parseTierParam(value)
            if (parsed.ok) navigate({ search: { tier: parsed.tier } })
          }}
          onRetry={() => list.refetch()}
          onOpen={(volumeId, element) => {
            opener.current = element
            setDrawer({ volumeId, open: true })
          }}
        />
        <p className="mt-4 text-xs text-muted-foreground">
          Assessment snapshot - 11 Feb 2026
        </p>
      </main>

      <VolumeDrawer
        volume={data?.volumes.find((volume) => volume.id === drawer?.volumeId)}
        open={drawer?.open ?? false}
        onOpenChange={(open) =>
          setDrawer((current) => current && { ...current, open })
        }
        returnFocusTo={opener}
      />
    </AppShell>
  )
}

/** Global counts. Unknown ("—") until the server answers. */
function GlobalCounts({ totals }: { totals: VolumeTotals | undefined }) {
  const volumes = totals?.volumes ?? "—"
  const needingReview = totals?.needingReview ?? "—"
  return (
    <p className="mt-4 mb-4 text-sm font-medium">
      {volumes} {volumes === 1 ? "volume" : "volumes"} · {needingReview}{" "}
      {needingReview === 1 ? "needs review" : "need review"}
    </p>
  )
}
