export default function HousingAssistanceLoading() {
  return (
    <div className="min-h-screen bg-[#faf6f0]">
      <div className="h-56 animate-pulse bg-[#231710]" />
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex gap-2">
          <div className="h-10 w-52 animate-pulse rounded-full bg-[#e4d8c8]" />
          <div className="h-10 w-52 animate-pulse rounded-full bg-[#e4d8c8]" />
          <div className="h-10 w-44 animate-pulse rounded-full bg-[#e4d8c8]" />
        </div>
        <div className="h-24 animate-pulse rounded-2xl border border-[#e4d8c8] bg-[#ffffff]" />
      </div>
    </div>
  );
}
