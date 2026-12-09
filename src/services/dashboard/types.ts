import type {
  DashboardFilters,
  DashboardSnapshot,
  ShiftScenarioKey,
} from "@/types/dashboard";

export interface DashboardQueryOptions {
  rebalanced: boolean;
  shiftScenario: ShiftScenarioKey;
}

export interface IDashboardRepository {
  readonly sourceName: "supabase" | "mock";
  getSnapshot(
    filters: DashboardFilters,
    options: DashboardQueryOptions
  ): Promise<DashboardSnapshot>;
  subscribeRealtime(onChange: () => void): () => void;
}
