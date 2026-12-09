import { getSupabaseClient } from "@/lib/supabase/client";
import type { DashboardFilters, DashboardSnapshot } from "@/types/dashboard";
import { MockDashboardRepository } from "./mockRepository";
import type { DashboardQueryOptions, IDashboardRepository } from "./types";

/**
 * Supabase Repository implementation for UPeU Conecta CRM.
 * Sends exact `p_date_preset`, `p_date_from`, `p_date_to`, `p_compare_previous`
 * along with cascading funnel/traffic/academic/advisor dimensions to RPC.
 */
export class SupabaseDashboardRepository implements IDashboardRepository {
  readonly sourceName = "supabase" as const;
  private readonly fallback = new MockDashboardRepository();

  async getSnapshot(
    filters: DashboardFilters,
    options: DashboardQueryOptions
  ): Promise<DashboardSnapshot> {
    const client = getSupabaseClient();
    if (!client) {
      return this.fallback.getSnapshot(filters, options);
    }

    try {
      const { data, error } = await client.rpc("get_conecta_dashboard_snapshot", {
        p_date_preset: filters.datePreset,
        p_date_from: filters.dateFrom,
        p_date_to: filters.dateTo,
        p_compare_previous: filters.comparePrevious,
        p_funnel: filters.funnel,
        p_origin: filters.origin,
        p_utm_campaigns: filters.campaigns,
        p_campus: filters.campus,
        p_faculty: filters.faculty,
        p_career: filters.career,
        p_advisor: filters.advisor,
        p_rebalanced: options.rebalanced,
        p_shift_scenario: options.shiftScenario,
      });

      if (!error && data && typeof data === "object") {
        const snapshot = data as unknown as DashboardSnapshot;
        return {
          ...snapshot,
          source: "supabase",
          lastUpdatedIso: new Date().toISOString(),
        };
      }

      const baseSnapshot = await this.fallback.getSnapshot(filters, options);
      const { data: advisorRows } = await client
        .from("crm_advisors")
        .select("*")
        .eq("is_active", true);

      if (advisorRows && advisorRows.length > 0 && !options.rebalanced) {
        const hydratedAdvisors = advisorRows.map((row) => ({
          id: row.code as DashboardSnapshot["advisorRanking"][number]["id"],
          initials: row.initials,
          avatarCls:
            row.active_leads > row.max_leads
              ? "bg-coral-soft text-coral-text"
              : row.active_leads < 32
              ? "bg-emerald-soft text-emerald-text"
              : "bg-navy-exec text-white",
          name: row.full_name,
          unit: row.unit_label,
          campus: (row.campus_code === "juliaca" || row.campus_code === "tarapoto"
            ? row.campus_code
            : "lima") as "lima" | "juliaca" | "tarapoto",
          funnels: ["all"] as DashboardFilters["funnel"][],
          activeLeads: row.active_leads,
          maxLeads: row.max_leads,
          firstRespMin: Number(row.avg_first_response_min),
          cadencePct: Number(row.cadence_compliance_pct),
          conversionPct: Number(row.conversion_pct),
          status: (row.active_leads > row.max_leads
            ? "saturado"
            : row.active_leads < 32
            ? "disponible"
            : "optima") as "saturado" | "disponible" | "optima",
        }));

        return {
          ...baseSnapshot,
          source: "supabase",
          advisorRanking: hydratedAdvisors,
          capacityControl: {
            ...baseSnapshot.capacityControl,
            advisors: hydratedAdvisors,
          },
        };
      }

      return { ...baseSnapshot, source: "supabase" };
    } catch {
      return this.fallback.getSnapshot(filters, options);
    }
  }

  subscribeRealtime(onChange: () => void): () => void {
    const client = getSupabaseClient();
    if (!client) return () => {};

    const channel = client
      .channel("upeu-conecta-crm-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "crm_leads" },
        () => onChange()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "crm_advisors" },
        () => onChange()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "crm_campaigns" },
        () => onChange()
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }
}
