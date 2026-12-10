import { cn } from "cn"
import { ChevronRightIcon, RefreshCwIcon } from "lucide-react"
import type * as React from "react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { TIERS, type Tier, type Volume } from "@/volumes/model"
import { ReviewStatus, TierBadge, volumeName } from "./volume-labels"

/** What the table body shows. The page derives it from the list query. */
export type TableState =
  | { kind: "loading" }
  | { kind: "error"; retrying: boolean }
  | { kind: "ready"; volumes: Volume[]; hasAnyVolume: boolean; busy: boolean }

const COLUMNS = [
  { label: "Volume", width: "29%" },
  { label: "Region", width: "14%" },
  { label: "Savings tier", width: "12%" },
  { label: "Finding", width: "27%" },
  { label: "Review status", width: "12%" },
  { label: "Details", width: "6%" },
]

const SKELETON_WIDTHS = [55, 62, 68, 74, 80, 55, 62]

export function VolumeTable({
  state,
  tier,
  onTierChange,
  onRetry,
  onOpen,
}: {
  state: TableState
  tier: Tier | undefined
  onTierChange: (value: string) => void
  onRetry: () => void
  onOpen: (volumeId: string, opener: HTMLElement) => void
}) {
  return (
    <section
      aria-label="Volumes"
      className="flex min-h-[360px] flex-1 flex-col overflow-hidden rounded-[10px] border bg-card"
    >
      <div className="flex flex-wrap items-end justify-between gap-3 border-b px-5 pt-3.5 pb-4">
        <div className="flex flex-col gap-2.5">
          <Label
            htmlFor="tier-filter"
            className="text-xs font-normal text-muted-foreground"
          >
            Savings tier
          </Label>
          <NativeSelect
            id="tier-filter"
            value={tier ?? "all"}
            disabled={state.kind !== "ready"}
            onChange={(event) => onTierChange(event.target.value)}
            className="w-[200px] [&_select]:h-10 [&_select]:bg-field [&_select]:pl-4 [&_select]:text-sm"
          >
            <NativeSelectOption value="all">All tiers</NativeSelectOption>
            {TIERS.map((option) => (
              <NativeSelectOption key={option} value={option}>
                {option}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        <p
          aria-live="polite"
          className="flex h-10 items-center text-sm text-muted-foreground"
        >
          {resultLabel(state)}
        </p>
      </div>

      {state.kind === "error" ? (
        <LoadError retrying={state.retrying} onRetry={onRetry} />
      ) : (
        <Table
          aria-busy={state.kind === "loading" || state.busy}
          containerClassName="flex-1 overflow-auto"
          className="min-w-[760px] table-fixed text-sm"
        >
          <colgroup>
            {COLUMNS.map((column) => (
              <col key={column.label} style={{ width: column.width }} />
            ))}
          </colgroup>
          <TableHeader className="sticky top-0 z-10 bg-card shadow-[inset_0_-1px_0_var(--border)] [&_tr]:border-b-0">
            <TableRow className="hover:bg-transparent">
              {COLUMNS.map((column) => (
                <TableHead
                  key={column.label}
                  className="h-11 px-4 text-xs font-semibold text-muted-foreground"
                >
                  {column.label}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody
            className={cn(
              "transition-opacity",
              state.kind === "ready" && state.busy && "opacity-60"
            )}
          >
            {state.kind === "loading" ? (
              <SkeletonRows />
            ) : state.volumes.length === 0 ? (
              <EmptyRow hasAnyVolume={state.hasAnyVolume} />
            ) : (
              state.volumes.map((volume) => (
                <VolumeRow key={volume.id} volume={volume} onOpen={onOpen} />
              ))
            )}
          </TableBody>
        </Table>
      )}

      <p className="border-t px-5 py-3.5 text-sm text-muted-foreground">
        Reviewing a volume keeps its savings tier and changes nothing in AWS.
      </p>
    </section>
  )
}

function resultLabel(state: TableState): string {
  switch (state.kind) {
    case "loading":
      return "Loading volumes…"
    case "error":
      return "Volumes couldn't be loaded"
    case "ready":
      return state.volumes.length === 1
        ? "1 volume"
        : `${state.volumes.length} volumes`
  }
}

function Cell({ className, ...props }: React.ComponentProps<"td">) {
  return (
    <TableCell
      className={cn(
        "px-4 py-3.5 align-top leading-5 whitespace-normal",
        className
      )}
      {...props}
    />
  )
}

function VolumeRow({
  volume,
  onOpen,
}: {
  volume: Volume
  onOpen: (volumeId: string, opener: HTMLElement) => void
}) {
  return (
    <TableRow className="h-[58px] hover:bg-white/[0.02]">
      <Cell>
        <button
          type="button"
          onClick={(event) => onOpen(volume.id, event.currentTarget)}
          className="rounded-sm text-left font-medium [overflow-wrap:anywhere] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {volume.name ?? (
            <>
              <span className="font-normal text-muted-foreground">
                Unnamed volume
              </span>
              <span className="block font-mono text-xs font-normal text-muted-foreground">
                {volume.id}
              </span>
            </>
          )}
        </button>
      </Cell>
      <Cell>{volume.region}</Cell>
      <Cell>
        <TierBadge tier={volume.tier} />
      </Cell>
      <Cell className="[overflow-wrap:anywhere]">{volume.findingSummary}</Cell>
      <Cell>
        <ReviewStatus reviewed={volume.reviewed} />
      </Cell>
      <Cell className="py-2.5 text-center">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Details for ${volumeName(volume)} (${volume.id})`}
          onClick={(event) => onOpen(volume.id, event.currentTarget)}
          className="text-muted-foreground hover:text-foreground"
        >
          <ChevronRightIcon />
        </Button>
      </Cell>
    </TableRow>
  )
}

function SkeletonRows() {
  return SKELETON_WIDTHS.map((width, row) => (
    <TableRow
      // biome-ignore lint/suspicious/noArrayIndexKey: static placeholder rows
      key={row}
      className="h-[58px] hover:bg-transparent"
    >
      <Cell className="align-middle">
        <Skeleton className="h-3 rounded-sm" style={{ width: `${width}%` }} />
      </Cell>
      <Cell className="align-middle">
        <Skeleton className="h-3 w-3/5 rounded-sm" />
      </Cell>
      <Cell className="align-middle">
        <Skeleton className="h-3 w-2/3 rounded-sm" />
      </Cell>
      <Cell className="align-middle">
        <Skeleton className="h-3 rounded-sm" style={{ width: `${width}%` }} />
      </Cell>
      <Cell className="align-middle">
        <Skeleton className="h-3 w-3/5 rounded-sm" />
      </Cell>
      <Cell className="align-middle">
        <Skeleton className="mx-auto h-3 w-5 rounded-sm" />
      </Cell>
    </TableRow>
  ))
}

function EmptyRow({ hasAnyVolume }: { hasAnyVolume: boolean }) {
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell colSpan={COLUMNS.length} className="py-16 text-center">
        <p className="text-base font-semibold">
          {hasAnyVolume ? "No volumes in this tier" : "No volumes to review"}
        </p>
        <p className="mt-1 text-muted-foreground">
          {hasAnyVolume
            ? "Choose another savings tier to see more volumes."
            : "This assessment found no storage volumes."}
        </p>
      </TableCell>
    </TableRow>
  )
}

function LoadError({
  retrying,
  onRetry,
}: {
  retrying: boolean
  onRetry: () => void
}) {
  return (
    <div
      role="alert"
      className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-12 text-center"
    >
      <p className="text-base font-semibold">Volumes couldn't be loaded</p>
      <p className="max-w-[360px] text-sm text-muted-foreground">
        The assessment didn't load. Nothing has changed. Try again.
      </p>
      <Button
        onClick={onRetry}
        disabled={retrying}
        className="mt-4 h-11 rounded-[7px] px-5 font-semibold"
      >
        <RefreshCwIcon className={retrying ? "animate-spin" : undefined} />
        {retrying ? "Retrying…" : "Retry"}
      </Button>
    </div>
  )
}
