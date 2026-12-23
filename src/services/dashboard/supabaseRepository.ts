import { getSupabaseClient } from "@/lib/supabase/client";
import type { DashboardFilters, DashboardSnapshot } from "@/types/dashboard";
import type { DashboardQueryOptions, IDashboardRepository } from "./types";

/**
 * Production Supabase Repository for UPeU Conecta CRM.
 * Calls `public.get_conecta_dashboard_snapshot` with an exact 1-to-1 parameter map
 * matching `supabase/schema.sql`. Retries once on transient Postgres 57014 timeout
 * and NEVER silently falls back to mock data.
 */
export class SupabaseDashboardRepository implements IDashboardRepository {
  readonly sourceName = "supabase" as const;

  async getSnapshot(
    filters: DashboardFilters,
    options: DashboardQueryOptions
  ): Promise<DashboardSnapshot> {
    const client = getSupabaseClient();
    if (!client) {
      throw new Error(
        "Supabase no está configurado. Verifica NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY en .env.local."
      );
    }

    const rpcParams = {
      p_date_preset: filters.datePreset,
      p_date_from: filters.dateFrom,
      p_date_to: filters.dateTo,
      p_compare_previous: filters.comparePrevious,
      p_funnel: filters.funnel,
      p_origin: filters.origin,
      p_utm_campaigns: filters.campaigns ?? [],
      p_campus: filters.campus,
      p_faculty: filters.faculty,
      p_career: filters.career,
      p_advisor: filters.advisor,
      p_rebalanced: options.rebalanced,
      p_shift_scenario: options.shiftScenario,
    };

    let result = await client.rpc("get_conecta_dashboard_snapshot", rpcParams);

    // Retry once on transient Postgres 57014 statement timeout (e.g. cold cache)
    if (result.error && result.error.code === "57014") {
      await new Promise((resolve) => setTimeout(resolve, 350));
      result = await client.rpc("get_conecta_dashboard_snapshot", rpcParams);
    }

    const { data, error } = result;

    if (error) {
      const codePart = error.code ? `[${error.code}] ` : "";
      const detailPart = error.details ? ` — ${error.details}` : "";
      const message = `Error en Supabase RPC get_conecta_dashboard_snapshot: ${codePart}${error.message}${detailPart}`;
      console.error(message, { error, rpcParams });
      throw new Error(message);
    }

    if (!data || typeof data !== "object") {
      const message =
        "Supabase RPC get_conecta_dashboard_snapshot devolvió una respuesta vacía o inválida.";
      console.error(message, { data, rpcParams });
      throw new Error(message);
    }

    const snapshot = data as unknown as DashboardSnapshot;
    const noNoaData =
      (snapshot.kpis?.noaProfiledPct ?? 0) === 0 &&
      (snapshot.kpis?.noaHotPct ?? 0) === 0 &&
      (snapshot.kpis?.noaWarmPct ?? 0) === 0 &&
      (snapshot.kpis?.noaColdPct ?? 0) === 0;

    const normalizedStages =
      noNoaData && snapshot.funnel?.stages
        ? snapshot.funnel.stages.map((st) =>
            st.id === "all-stage-2" && st.count === 0
              ? { ...st, name: "2. Pre-calificado NOA IA (Sin datos)" }
              : st
          )
        : snapshot.funnel?.stages ?? [];

    return {
      ...snapshot,
      funnel: {
        ...snapshot.funnel,
        stages: normalizedStages,
      },
      source: "supabase",
      lastUpdatedIso: snapshot.lastUpdatedIso || new Date().toISOString(),
    };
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
