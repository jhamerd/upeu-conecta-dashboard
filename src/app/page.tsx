import { DashboardClient } from "@/components/dashboard/DashboardClient";
import { getDashboardRepository } from "@/services/dashboard";
import { createDefaultFilters } from "@/services/dashboard/catalog";
import { createEmptySnapshot } from "@/services/dashboard/emptySnapshot";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const defaultFilters = createDefaultFilters();
  const repository = getDashboardRepository();

  try {
    const initialSnapshot = await repository.getSnapshot(defaultFilters, {
      rebalanced: false,
      shiftScenario: "actual",
    });
    return (
      <DashboardClient initialSnapshot={initialSnapshot} initialError={null} />
    );
  } catch (err) {
    const errorMessage =
      err instanceof Error
        ? err.message
        : "No se pudo consultar Supabase RPC get_conecta_dashboard_snapshot.";
    return (
      <DashboardClient
        initialSnapshot={createEmptySnapshot(defaultFilters, repository.sourceName)}
        initialError={errorMessage}
      />
    );
  }
}
