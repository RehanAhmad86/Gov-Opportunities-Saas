import UsStatesChoroplethMap from "@/components/states/UsStatesChoroplethMap";
import { getCachedAllStateHubSummaries } from "@/services/platform/state-hub.service";

export default async function HomeStatesMapSection() {
  const { states } = await getCachedAllStateHubSummaries();

  return (
    <section
      aria-label="Interactive US Funding Map"
      className="border-b border-[#e4d8c8] bg-[#faf6f0] px-4 py-8 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        <UsStatesChoroplethMap states={states} hideHeaderText />
      </div>
    </section>
  );
}
