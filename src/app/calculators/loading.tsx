export default function CalculatorsLoading() {
  return (
    <div className="min-h-screen bg-[#faf6f0] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-5">
        <div className="h-44 animate-pulse rounded-2xl bg-[#2b1d14]" />
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-7">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-[#ffffff]" />
          ))}
        </div>
        <div className="h-96 animate-pulse rounded-2xl bg-[#ffffff]" />
      </div>
    </div>
  );
}
