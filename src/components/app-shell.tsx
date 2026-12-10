import {
  CameraIcon,
  ChevronRightIcon,
  GaugeIcon,
  HardDriveIcon,
  PiggyBankIcon,
  ScanSearchIcon,
  SettingsIcon,
} from "lucide-react"
import type * as React from "react"

const NAV_ITEMS = [
  { label: "Dashboard", icon: GaugeIcon },
  { label: "Volumes", icon: HardDriveIcon },
  { label: "Waste review", icon: ScanSearchIcon, current: true },
  { label: "Snapshots", icon: CameraIcon },
  { label: "Savings", icon: PiggyBankIcon },
  { label: "Settings", icon: SettingsIcon },
]

/** Decorative Datafy chrome: sidebar, breadcrumb, and workspace chip. */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-svh">
      <aside className="hidden w-[200px] shrink-0 flex-col border-r border-sidebar-border bg-sidebar px-3 pt-5 md:flex">
        <div className="flex items-center gap-2 px-2">
          <span
            aria-hidden="true"
            className="flex size-7 items-center justify-center rounded-md bg-primary text-sm font-semibold text-primary-foreground"
          >
            D
          </span>
          <span className="text-base font-semibold">Datafy</span>
        </div>
        <nav aria-label="Main" className="mt-6">
          <ul className="flex flex-col">
            {NAV_ITEMS.map(({ label, icon: Icon, current }) => (
              <li
                key={label}
                aria-current={current ? "page" : undefined}
                className="flex h-10 items-center gap-2.5 rounded-lg px-3 text-sm text-sidebar-foreground aria-[current=page]:bg-sidebar-accent aria-[current=page]:text-sidebar-accent-foreground"
              >
                <Icon aria-hidden="true" className="size-4" />
                {label}
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[68px] shrink-0 items-center justify-between gap-4 border-b px-4 md:px-[34px]">
          <nav aria-label="Breadcrumb">
            <ol className="flex items-center gap-2 text-sm">
              <li className="text-muted-foreground">Volumes</li>
              <li aria-hidden="true">
                <ChevronRightIcon className="size-3.5 text-muted-foreground" />
              </li>
              <li aria-current="page">Waste review</li>
            </ol>
          </nav>
          <span className="rounded-full border bg-secondary px-3 py-1 text-xs text-muted-foreground">
            Demo workspace
          </span>
        </header>
        {children}
      </div>
    </div>
  )
}
