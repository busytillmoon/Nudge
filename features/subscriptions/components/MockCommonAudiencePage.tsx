export function MockCommonAudiencePage() {
  return (
    <div className="min-h-[calc(100vh-56px)] flex flex-col relative bg-primary-bg">
      {/* Chat area mock */}
      <div className="flex-1 flex">
        {/* Left chat panel */}
        <div className="flex-1 flex flex-col p-6 gap-4">
          {/* Welcome categories */}
          <div className="flex items-center justify-center flex-1">
            <div className="max-w-lg w-full space-y-6">
              <div className="text-center space-y-2">
                <div className="h-6 w-48 mx-auto rounded bg-subtle-border/60" />
                <div className="h-4 w-64 mx-auto rounded bg-subtle-border/40" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                {["Measure", "Research", "Execute"].map((label) => (
                  <div key={label} className="p-4 rounded-xl border border-subtle-border bg-primary-card">
                    <div className="h-6 w-6 rounded bg-subtle-border/60 mb-3" />
                    <div className="h-4 w-16 rounded bg-subtle-border/50 mb-2" />
                    <div className="space-y-1.5">
                      <div className="h-3 w-full rounded bg-subtle-border/30" />
                      <div className="h-3 w-3/4 rounded bg-subtle-border/30" />
                    </div>
                  </div>
                ))}
              </div>
              {/* Suggestion pills */}
              <div className="flex flex-wrap gap-2 justify-center">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-8 rounded-full bg-subtle-border/40 px-4 flex items-center">
                    <div className="h-5 w-5 rounded-full bg-subtle-border/60 mr-2" />
                    <div className="h-3 rounded bg-subtle-border/50" style={{ width: `${50 + i * 12}px` }} />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Chat input mock */}
          <div className="border-t border-subtle-border pt-3">
            <div className="h-10 rounded-lg bg-secondary-bg border border-subtle-border" />
          </div>
        </div>

        {/* Right sidebar mock */}
        <div className="w-[360px] border-l border-subtle-border p-4 space-y-3 hidden lg:block">
          <div className="flex items-center gap-2 text-xs">
            <div className="h-3 w-20 rounded bg-subtle-border/50" />
            <div className="h-1 w-1 rounded-full bg-subtle-border" />
            <div className="h-3 w-24 rounded bg-subtle-border/40" />
          </div>
          {/* Table rows */}
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 p-2 rounded-lg bg-secondary-bg/50">
              <div className="h-8 w-8 rounded-full bg-subtle-border/60 shrink-0" />
              <div className="flex-1 space-y-1.5">
                <div className="h-3 rounded bg-subtle-border/50" style={{ width: `${60 + (i % 3) * 20}%` }} />
                <div className="h-2.5 w-16 rounded bg-subtle-border/30" />
              </div>
              <div className="h-3 w-10 rounded bg-subtle-border/40" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
