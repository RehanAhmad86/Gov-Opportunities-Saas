export default function UseCaseRoleLoading() {
  return (
    <div className="min-h-screen bg-[#f3ede2]">
      <div className="h-16 bg-[#241811]" />
      <div className="h-64 bg-[#2b1d14]" />
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="h-56 animate-pulse rounded-2xl bg-[#ffffff]" />
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-64 animate-pulse rounded-2xl bg-[#ffffff]" />
          ))}
        </div>
      </div>
    </div>
  );
}
