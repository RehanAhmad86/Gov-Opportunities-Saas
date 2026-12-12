export default function EnvironmentAndSustainabilityLoading() {
  return (
    <div className="min-h-screen bg-[#faf6f0] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="h-44 animate-pulse rounded-2xl bg-[#2b1d14]" />
        <div className="h-14 animate-pulse rounded-2xl bg-[#e4d8c8]" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
          <div className="hidden h-96 animate-pulse rounded-2xl bg-[#ffffff] lg:block" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-56 animate-pulse rounded-2xl bg-[#ffffff]" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
