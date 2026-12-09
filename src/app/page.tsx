import { DashboardClient } from "@/components/dashboard/DashboardClient";
import { getDashboardRepository } from "@/services/dashboard";
import { createDefaultFilters } from "@/services/dashboard/catalog";

export default async function HomePage() {
  const repository = getDashboardRepository();
  const initialSnapshot = await repository.getSnapshot(createDefaultFilters(), {
    rebalanced: false,
    shiftScenario: "actual",
  });

  return <DashboardClient initialSnapshot={initialSnapshot} />;
}
