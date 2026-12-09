import { shouldUseSupabase } from "@/lib/supabase/client";
import type { DashboardSnapshot } from "@/types/dashboard";
import { MockDashboardRepository } from "./mockRepository";
import { SupabaseDashboardRepository } from "./supabaseRepository";
import type { IDashboardRepository } from "./types";

let repositoryInstance: IDashboardRepository | null = null;

/**
 * Decoupled factory returning either the Supabase repository (when configured)
 * or the local analytical Mock repository. UI components consume this facade
 * exclusively and never couple directly to Supabase SDK calls.
 */
export function getDashboardRepository(): IDashboardRepository {
  if (!repositoryInstance) {
    repositoryInstance = shouldUseSupabase()
      ? new SupabaseDashboardRepository()
      : new MockDashboardRepository();
  }
  return repositoryInstance;
}

export function buildExecutiveCsv(snapshot: DashboardSnapshot): string {
  const rows: string[][] = [
    ["UPeU Conecta CRM — Reporte Ejecutivo Multi-Embudo"],
    ["Generado", snapshot.lastUpdatedIso],
    ["Fuente de datos", snapshot.source.toUpperCase()],
    [
      "Filtros",
      `Preset=${snapshot.filters.datePreset} | Desde=${snapshot.filters.dateFrom} | Hasta=${snapshot.filters.dateTo} (${snapshot.selectedDaysCount}d) | Comparar=${snapshot.filters.comparePrevious ? "Sí" : "No"} | Embudo=${snapshot.filters.funnel} | Tráfico=${snapshot.filters.origin} | Pautas=${snapshot.filters.campaigns.length > 0 ? snapshot.filters.campaigns.join(",") : "todas"} | Campus=${snapshot.filters.campus} | Facultad=${snapshot.filters.faculty} | Carrera=${snapshot.filters.career} | Asesor=${snapshot.filters.advisor}`,
    ],
    [],
    ["KPI", "Valor", "Detalle"],
    [
      "Leads Totales Captados",
      String(snapshot.kpis.totalLeads),
      `Pauta ${snapshot.kpis.pautaSharePct}% / Orgánico ${snapshot.kpis.organicoSharePct}%`,
    ],
    [
      "Perfilados por NOA IA",
      `${snapshot.kpis.noaProfiledPct}%`,
      `Caliente ${snapshot.kpis.noaHotPct}% · Tibio ${snapshot.kpis.noaWarmPct}% · Frío ${snapshot.kpis.noaColdPct}%`,
    ],
    [
      "Cola Crítica Sin Gestionar",
      String(snapshot.kpis.criticalQueueCount),
      `${snapshot.kpis.criticalOver15mCount} leads superan SLA > 15m`,
    ],
    [
      "Contactabilidad Efectiva",
      `${snapshot.kpis.contactabilityPct}%`,
      `${snapshot.kpis.bidirectionalLeads} leads en conversación bidireccional`,
    ],
    [
      "Conversión Final (Lamb Admisión)",
      `${snapshot.kpis.finalConversionPct}%`,
      `${snapshot.kpis.enrolledCount} Inscritos · ${snapshot.kpis.admittedCount} Ingresantes`,
    ],
    [
      "Capacidad del Equipo",
      `${snapshot.kpis.teamSaturationPct}%`,
      `${snapshot.kpis.saturatedAdvisorsCount} asesores saturados`,
    ],
    [],
    ["Etapa del Embudo", "Leads", "% vs Inicio", "Tiempo Promedio"],
    ...snapshot.funnel.stages.map((s) => [s.name, String(s.count), s.pct, s.days]),
    [],
    ["Campaña Activa", "Inversión (S/)", "CPL (S/)", "CAC (S/)", "Inscritos", "ROAS"],
    ...snapshot.roiAndAttribution.campaigns.map((c) => [
      c.name,
      String(c.investmentSoles),
      String(c.cplSoles),
      String(c.cacSoles),
      String(c.enrolled),
      `${c.roas}x`,
    ]),
  ];

  const escapeCell = (cell: string) =>
    `"${cell.replaceAll('"', '""')}"`;

  return "\uFEFF" + rows.map((row) => row.map(escapeCell).join(",")).join("\n");
}
