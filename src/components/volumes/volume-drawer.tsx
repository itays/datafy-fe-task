import { useMutation, useQueryClient } from "@tanstack/react-query"
import { cn } from "cn"
import {
  CircleAlertIcon,
  CircleCheckIcon,
  Loader2Icon,
  RefreshCwIcon,
  XIcon,
} from "lucide-react"
import type * as React from "react"
import { useEffect, useId, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"
import { type ApiRequestError, saveReview } from "@/volumes/api-client"
import { formatGiB, formatUsd, formatUtcDate } from "@/volumes/format"
import { REVIEW_NOTE_MAX_LENGTH, type Volume } from "@/volumes/model"
import { ReviewStatus, TierBadge } from "./volume-labels"

export function VolumeDrawer({
  volume,
  open,
  onOpenChange,
  returnFocusTo,
}: {
  volume: Volume | undefined
  open: boolean
  onOpenChange: (open: boolean) => void
  returnFocusTo: React.RefObject<HTMLElement | null>
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        showCloseButton={false}
        finalFocus={returnFocusTo}
        className="gap-0 bg-popover data-[side=right]:w-full data-[side=right]:max-w-[428px] data-[side=right]:sm:max-w-[428px]"
      >
        {/* Keyed by id, and unmounted on close, so an unsaved note never carries over. */}
        {volume && <DrawerBody key={volume.id} listed={volume} />}
      </SheetContent>
    </Sheet>
  )
}

function DrawerBody({ listed }: { listed: Volume }) {
  const queryClient = useQueryClient()
  const [note, setNote] = useState("")
  const [blankError, setBlankError] = useState(false)
  const textarea = useRef<HTMLTextAreaElement>(null)
  const ids = useId()
  const save = useMutation<{ volume: Volume }, ApiRequestError, string>({
    mutationFn: (text) => saveReview(listed.id, text),
    onSettled: (_data, error) => {
      // A rejected note changes nothing on the server. Anything else may have.
      if (error?.code !== "invalid_note") {
        return queryClient.invalidateQueries({ queryKey: ["volumes"] })
      }
    },
  })
  // Show the saved volume at once instead of waiting for the list refetch.
  const volume = save.data?.volume ?? listed

  const noteError = blankError
    ? "Enter a review note before saving."
    : save.error?.code === "invalid_note"
      ? save.error.message
      : null
  const saveError =
    save.error && save.error.code !== "invalid_note" ? save.error : null

  function submit(event?: React.FormEvent) {
    event?.preventDefault()
    if (save.isPending) return
    if (note.trim() === "") {
      setBlankError(true)
      textarea.current?.focus()
      return
    }
    save.mutate(note)
  }

  return (
    <>
      <SheetHeader className="gap-2.5 border-b px-6 pt-6 pb-4">
        <div className="flex items-start justify-between gap-4">
          <SheetTitle
            className={cn(
              "text-[22px] leading-tight font-semibold [overflow-wrap:anywhere]",
              volume.name === null && "text-muted-foreground"
            )}
          >
            {volume.name ?? "Unnamed volume"}
          </SheetTitle>
          <SheetClose
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                className="-mt-0.5 -mr-2 text-muted-foreground hover:text-foreground"
              />
            }
          >
            <XIcon className="size-5" />
            <span className="sr-only">Close</span>
          </SheetClose>
        </div>
        <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
          <TierBadge tier={volume.tier} />
          {volume.region}
        </div>
      </SheetHeader>

      <div className="flex-1 overflow-y-auto px-6 pt-4 pb-5 text-sm">
        <dl className="grid grid-cols-[144px_1fr] gap-x-3 gap-y-2.5">
          <Detail label="Owner">{volume.owner ?? "Unknown owner"}</Detail>
          <Detail label="Last attached">
            {volume.lastAttached ? (
              <time dateTime={volume.lastAttached}>
                {formatUtcDate(volume.lastAttached)}
              </time>
            ) : (
              "Not available"
            )}
          </Detail>
          <Detail label="Volume ID">
            <span className="font-mono text-[13px]">{volume.id}</span>
          </Detail>
          <Detail label="Volume type">{volume.volumeType}</Detail>
          <Detail label="Size">{formatGiB(volume.sizeGiB)}</Detail>
          <Detail label="State">{volume.state}</Detail>
          <Detail label="Monthly cost">
            {formatUsd(volume.monthlyCostUsd)}
          </Detail>
          <Detail label="Est. monthly savings">
            <span className="font-semibold">
              {formatUsd(volume.estimatedMonthlySavingsUsd)}
            </span>
          </Detail>
        </dl>

        <h3 className="mt-5 font-semibold">Evidence</h3>
        <ul className="mt-3 flex flex-col gap-2">
          {volume.evidence.map((item) => (
            <li
              key={item.title}
              className="rounded-lg border px-3.5 py-3 leading-5"
            >
              <p className="font-medium">{item.title}</p>
              <p className="mt-0.5 text-foreground/85">{item.detail}</p>
            </li>
          ))}
        </ul>

        <h3 className="mt-6 font-semibold">Review</h3>
        <p className="mt-2.5">
          <ReviewStatus reviewed={volume.reviewed} />
        </p>
        {volume.reviewed ? (
          <SavedNote note={volume.reviewNote} justSaved={save.isSuccess} />
        ) : (
          <form
            id={`${ids}-form`}
            onSubmit={submit}
            noValidate
            className="mt-4"
          >
            <div className="flex items-baseline justify-between">
              <Label htmlFor={`${ids}-note`} className="font-semibold">
                Review note
              </Label>
              <span
                id={`${ids}-counter`}
                className="text-xs text-muted-foreground"
              >
                {note.length}/{REVIEW_NOTE_MAX_LENGTH}
              </span>
            </div>
            <Textarea
              ref={textarea}
              id={`${ids}-note`}
              value={note}
              maxLength={REVIEW_NOTE_MAX_LENGTH}
              readOnly={save.isPending}
              aria-invalid={noteError !== null}
              aria-describedby={
                noteError ? `${ids}-error ${ids}-counter` : `${ids}-counter`
              }
              onChange={(event) => {
                setNote(event.target.value)
                setBlankError(false)
                if (save.error?.code === "invalid_note") save.reset()
              }}
              className="mt-2 field-sizing-fixed min-h-[82px] resize-y bg-field px-3.5 py-2.5 text-sm md:text-sm dark:bg-field"
            />
            {noteError && (
              <p
                id={`${ids}-error`}
                className="mt-2 flex items-center gap-1.5 text-destructive"
              >
                <CircleAlertIcon
                  aria-hidden="true"
                  className="size-4 shrink-0"
                />
                {noteError}
              </p>
            )}
          </form>
        )}
      </div>

      {!volume.reviewed && (
        <div className="flex flex-col gap-3 border-t px-6 py-4 text-sm">
          {saveError && (
            <div
              role="alert"
              className="flex items-center gap-3 rounded-lg border border-destructive/60 bg-destructive/10 px-3.5 py-3"
            >
              <CircleAlertIcon
                aria-hidden="true"
                className="size-4 shrink-0 text-destructive"
              />
              <p className="flex-1">
                {saveError.retryable
                  ? "Review wasn't saved. Your note is kept."
                  : saveError.message}
              </p>
              {saveError.retryable && (
                <Button
                  type="submit"
                  form={`${ids}-form`}
                  variant="outline"
                  size="sm"
                  disabled={save.isPending}
                >
                  <RefreshCwIcon />
                  Retry
                </Button>
              )}
            </div>
          )}
          <Button
            type="submit"
            form={`${ids}-form`}
            disabled={save.isPending}
            className="h-11 w-full rounded-[7px] font-semibold hover:bg-primary hover:brightness-110 disabled:opacity-80"
          >
            {save.isPending ? (
              <>
                <Loader2Icon aria-hidden="true" className="animate-spin" />
                Saving review…
              </>
            ) : (
              "Save review"
            )}
          </Button>
        </div>
      )}
    </>
  )
}

function Detail({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="[overflow-wrap:anywhere]">{children}</dd>
    </>
  )
}

function SavedNote({
  note,
  justSaved,
}: {
  note: string | null
  justSaved: boolean
}) {
  const confirmation = useRef<HTMLParagraphElement>(null)
  // The save button is gone now, so move focus somewhere meaningful.
  useEffect(() => {
    if (justSaved) confirmation.current?.focus()
  }, [justSaved])

  return (
    <>
      {note && (
        <div className="mt-3 rounded-lg border px-3.5 py-3">
          <p className="text-xs text-muted-foreground">Review note</p>
          <p className="mt-1 [overflow-wrap:anywhere] whitespace-pre-wrap">
            {note}
          </p>
        </div>
      )}
      {justSaved && (
        <p
          ref={confirmation}
          tabIndex={-1}
          role="status"
          className="mt-4 inline-flex items-center gap-1.5 text-reviewed outline-none"
        >
          <CircleCheckIcon aria-hidden="true" className="size-4" />
          Review saved.
        </p>
      )}
    </>
  )
}
