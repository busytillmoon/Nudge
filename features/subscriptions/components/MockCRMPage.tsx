export function MockCRMPage() {
  const mockTabs = ["All", "Projects", "Service Providers", "VCs", "Outreach"];

  return (
    <div className="min-h-[calc(100vh-56px)] flex flex-col bg-primary-bg p-4">
      {/* Header */}
      <div className="mb-4">
        <div className="h-6 w-32 rounded bg-subtle-border/60 mb-2" />
        <div className="h-4 w-56 rounded bg-subtle-border/40" />
      </div>

      {/* Filter bar */}
      <div className="flex items-center gap-2 mb-4">
        <div className="h-9 w-48 rounded-lg bg-secondary-bg border border-subtle-border" />
        <div className="h-9 w-28 rounded-lg bg-secondary-bg border border-subtle-border" />
        <div className="h-9 w-28 rounded-lg bg-secondary-bg border border-subtle-border" />
        <div className="flex-1" />
        <div className="h-9 w-24 rounded-lg bg-subtle-border/50" />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-4 border-b border-subtle-border">
        {mockTabs.map((tab, i) => (
          <div
            key={tab}
            className={`px-3 py-2 text-sm rounded-t-lg ${
              i === 0
                ? "bg-primary-card border border-b-0 border-subtle-border text-primary-text font-medium"
                : "text-secondary-text"
            }`}
          >
            {tab}
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="rounded-xl border border-subtle-border bg-primary-card overflow-hidden">
        {/* Table header */}
        <div className="flex items-center gap-4 px-4 py-3 border-b border-subtle-border bg-secondary-bg/50">
          <div className="h-3 w-32 rounded bg-subtle-border/50" />
          <div className="h-3 w-24 rounded bg-subtle-border/40" />
          <div className="h-3 w-20 rounded bg-subtle-border/40" />
          <div className="flex-1" />
          <div className="h-3 w-16 rounded bg-subtle-border/40" />
          <div className="h-3 w-16 rounded bg-subtle-border/40" />
        </div>

        {/* Table rows */}
        {Array.from({ length: 10 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-4 px-4 py-3 border-b border-subtle-border last:border-b-0"
          >
            <div className="flex items-center gap-3 min-w-[200px]">
              <div className="h-9 w-9 rounded-full bg-subtle-border/60 shrink-0" />
              <div className="space-y-1.5">
                <div
                  className="h-3.5 rounded bg-subtle-border/50"
                  style={{ width: `${80 + (i % 4) * 20}px` }}
                />
                <div className="h-2.5 w-16 rounded bg-subtle-border/30" />
              </div>
            </div>
            <div className="h-3 w-20 rounded bg-subtle-border/40" />
            <div className="h-3 w-16 rounded bg-subtle-border/30" />
            <div className="flex-1" />
            <div className="h-3 w-12 rounded bg-subtle-border/40" />
            <div className="h-6 w-16 rounded-full bg-subtle-border/30" />
          </div>
        ))}
      </div>
    </div>
  );
}
