import { createFileRoute } from "@tanstack/react-router"
import { AppShell } from "@/components/app-shell"

export const Route = createFileRoute("/")({ component: WasteReviewPage })

function WasteReviewPage() {
  return (
    <AppShell>
      <main className="flex min-h-0 flex-1 flex-col px-4 pt-9 pb-5 md:px-[34px]">
        <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
          Cost optimization
        </p>
        <h1 className="mt-3 text-[29px] leading-tight font-semibold">
          Storage volume waste review
        </h1>
        <p className="mt-1.5 text-[15px] text-muted-foreground">
          Understand the waste. Inspect the evidence. Record your review.
        </p>
      </main>
    </AppShell>
  )
}
