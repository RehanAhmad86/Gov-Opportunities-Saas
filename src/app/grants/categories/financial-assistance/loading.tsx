export default function FinancialAssistanceLoading() {
  return (
    <div className="min-h-screen bg-[#faf6f0]">
      <div className="h-56 animate-pulse bg-[#231710]" />
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex gap-2">
          <div className="h-10 w-44 animate-pulse rounded-full bg-[#e4d8c8]" />
          <div className="h-10 w-44 animate-pulse rounded-full bg-[#e4d8c8]" />
          <div className="h-10 w-36 animate-pulse rounded-full bg-[#e4d8c8]" />
        </div>
        <div className="h-24 animate-pulse rounded-2xl border border-[#e4d8c8] bg-[#ffffff]" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
          <div className="hidden h-96 animate-pulse rounded-2xl border border-[#e4d8c8] bg-[#ffffff] lg:block" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-60 animate-pulse rounded-2xl border border-[#e4d8c8] bg-[#ffffff]"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
