// Full-page loading skeletons that mirror the dashboard layouts, so content
// appears in place without the page jumping when data arrives.

function Bone({ className = '' }) {
  return <div className={`hm-skeleton rounded-md ${className}`} aria-hidden />
}

function Card({ className = '', children }) {
  return <div className={`rounded-2xl border border-border bg-surface p-5 shadow-sm ${className}`}>{children}</div>
}

function CardTitle({ width = 'w-32' }) {
  return (
    <div className="mb-5 flex items-center gap-2">
      <Bone className="h-4 w-4 rounded" />
      <Bone className={`h-4 ${width}`} />
    </div>
  )
}

function KpiRow() {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="flex items-center gap-3.5 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
          <Bone className="h-12 w-12 shrink-0 rounded-2xl" />
          <div className="flex-1 space-y-2">
            <Bone className="h-3 w-20" />
            <Bone className="h-6 w-10" />
            <Bone className="h-2.5 w-24" />
          </div>
        </div>
      ))}
    </div>
  )
}

function LoadingShell({ children }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="space-y-3">
      <span className="sr-only">Loading dashboard…</span>
      {children}
    </div>
  )
}

/** Owner / supervisor / front-office layout. */
export function OpsSkeleton() {
  return (
    <LoadingShell>
      <KpiRow />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Today's operations: ring + four lines */}
        <Card className="lg:col-span-4">
          <CardTitle width="w-36" />
          <div className="flex items-center gap-5">
            <div className="hm-skeleton h-28 w-28 shrink-0 rounded-full" aria-hidden>
              <div className="absolute inset-[14px] rounded-full bg-surface" />
            </div>
            <div className="flex-1 space-y-3">
              {['w-28', 'w-32', 'w-24', 'w-20'].map((w) => (
                <div key={w} className="flex items-center gap-2.5">
                  <Bone className="h-4 w-4 rounded-full" />
                  <Bone className={`h-3 ${w}`} />
                </div>
              ))}
            </div>
          </div>
          <Bone className="mt-6 h-2 w-full rounded-full" />
        </Card>

        {/* Room status: donut + legend */}
        <Card className="lg:col-span-4">
          <CardTitle width="w-28" />
          <div className="flex items-center gap-5">
            <div className="hm-skeleton h-[148px] w-[148px] shrink-0 rounded-full" aria-hidden>
              <div className="absolute inset-[18px] rounded-full bg-surface" />
            </div>
            <div className="flex-1 space-y-3.5">
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Bone className="h-2.5 w-2.5 rounded-full" />
                    <Bone className="h-3 w-20" />
                  </div>
                  <Bone className="h-3 w-4" />
                </div>
              ))}
            </div>
          </div>
        </Card>

        {/* Quick actions: 2x2 tiles */}
        <Card className="lg:col-span-4">
          <CardTitle width="w-28" />
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="flex flex-col items-center gap-2 rounded-xl border border-border p-4">
                <Bone className="h-6 w-6 rounded-lg" />
                <Bone className="h-3 w-16" />
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Needs attention */}
      <Card>
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bone className="h-4 w-4 rounded" />
            <Bone className="h-4 w-32" />
          </div>
          <Bone className="h-5 w-8 rounded-full" />
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="flex items-center gap-3 rounded-xl border border-border p-3.5">
              <Bone className="h-9 w-9 shrink-0 rounded-lg" />
              <div className="flex-1 space-y-2">
                <Bone className="h-3 w-3/4" />
                <Bone className="h-2.5 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Staff + status breakdowns */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardTitle width="w-32" />
          <div className="space-y-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="space-y-2">
                <div className="flex justify-between">
                  <Bone className="h-3 w-24" />
                  <Bone className="h-3 w-20" />
                </div>
                <Bone className="h-2 w-full rounded-full" />
              </div>
            ))}
          </div>
        </Card>
        <Card className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-7">
          {Array.from({ length: 2 }, (_, c) => (
            <div key={c}>
              <CardTitle width="w-28" />
              <div className="space-y-4">
                {['w-full', 'w-2/3', 'w-1/3'].map((w) => (
                  <div key={w} className="space-y-2">
                    <div className="flex justify-between">
                      <Bone className="h-3 w-24" />
                      <Bone className="h-3 w-4" />
                    </div>
                    <Bone className={`h-2 rounded ${w}`} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </Card>
      </div>
    </LoadingShell>
  )
}

/** Housekeeping layout. */
export function HkSkeleton() {
  return (
    <LoadingShell>
      <KpiRow />

      {/* Next-up banner */}
      <div className="flex items-center gap-4 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
        <Bone className="h-12 w-12 shrink-0 rounded-xl" />
        <div className="flex-1 space-y-2">
          <Bone className="h-2.5 w-16" />
          <Bone className="h-4 w-48" />
          <Bone className="h-2.5 w-36" />
        </div>
        <Bone className="hidden h-9 w-16 rounded-lg sm:block" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* My rooms */}
        <Card className="lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bone className="h-4 w-4 rounded" />
              <Bone className="h-4 w-24" />
            </div>
            <Bone className="h-3 w-24" />
          </div>
          <div className="space-y-2">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="flex items-center gap-3 rounded-xl border border-border p-3">
                <Bone className="h-11 w-11 shrink-0 rounded-lg" />
                <div className="flex-1 space-y-2">
                  <Bone className="h-3.5 w-24" />
                  <div className="flex gap-2">
                    <Bone className="h-2.5 w-24" />
                    <Bone className="h-4 w-28 rounded-full" />
                  </div>
                </div>
                <Bone className="h-8 w-28 shrink-0 rounded-lg" />
              </div>
            ))}
          </div>
        </Card>

        {/* My work cards */}
        <div className="space-y-4 lg:col-span-5">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bone className="h-4 w-4 rounded" />
                  <Bone className="h-4 w-28" />
                </div>
                <Bone className="h-3 w-6" />
              </div>
              <div className="mt-3 flex gap-1.5">
                <Bone className="h-6 w-28 rounded-full" />
                <Bone className="h-6 w-20 rounded-full" />
              </div>
            </div>
          ))}
          <div className="flex items-center gap-3 rounded-2xl border border-dashed border-border bg-surface p-4">
            <Bone className="h-9 w-9 rounded-lg" />
            <div className="flex-1 space-y-2">
              <Bone className="h-3 w-40" />
              <Bone className="h-2.5 w-28" />
            </div>
          </div>
        </div>
      </div>
    </LoadingShell>
  )
}
