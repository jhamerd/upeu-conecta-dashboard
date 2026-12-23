import { DashboardClient } from "@/components/dashboard/DashboardClient";
import { getDashboardRepository } from "@/services/dashboard";
import { createDefaultFilters } from "@/services/dashboard/catalog";
import { createEmptySnapshot } from "@/services/dashboard/emptySnapshot";
import { fetchPautaDetails } from "@/services/dashboard/pautaDetailsService";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const defaultFilters = createDefaultFilters();
  const repository = getDashboardRepository();

  try {
    // Sequential execution avoids competing against Supabase anon 3s timeout on cold SSR start
    const initialSnapshot = await repository.getSnapshot(defaultFilters, {
      rebalanced: false,
      shiftScenario: "actual",
    });
    const initialPautaDetails = await fetchPautaDetails(defaultFilters);

    return (
      <DashboardClient
        initialSnapshot={initialSnapshot}
        initialPautaDetails={initialPautaDetails}
        initialError={null}
      />
    );
  } catch (err) {
    const errorMessage =
      err instanceof Error
        ? err.message
        : "No se pudo consultar Supabase RPC get_conecta_dashboard_snapshot.";
    return (
      <DashboardClient
        initialSnapshot={createEmptySnapshot(defaultFilters, repository.sourceName)}
        initialPautaDetails={{
          totalMatchedLeads: 0,
          campaigns: [],
          schools: [],
          modalities: [],
          searchTerms: [],
          leads: [],
          dailyBreakdown: [],
        }}
        initialError={errorMessage}
      />
    );
  }
}
