export default function OpportunityDetailLoading() {
  return (
    <div className="min-h-screen bg-[#faf6f0]">
      <div className="h-44 animate-pulse border-b border-[#e4d8c8] bg-[#f3ece2]" />
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-7 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="space-y-6 lg:col-span-8">
          <div className="h-40 animate-pulse rounded-2xl border border-[#e4d8c8] bg-[#ffffff]" />
          <div className="h-56 animate-pulse rounded-2xl border border-[#e4d8c8] bg-[#ffffff]" />
        </div>
        <div className="space-y-5 lg:col-span-4">
          <div className="h-48 animate-pulse rounded-2xl border border-[#e4d8c8] bg-[#ffffff]" />
          <div className="h-44 animate-pulse rounded-2xl border border-[#e4d8c8] bg-[#ffffff]" />
        </div>
      </div>
    </div>
  );
}
