"use client";

import { useMemo } from "react";
import { REAL_META_ADS_METRICS } from "@/services/dashboard/metaAdsMetrics";
import type {
  DashboardFilters,
  PautaDetailsData,
  RoiAndAttributionData,
} from "@/types/dashboard";

interface RoiAndAttributionSectionProps {
  roiAndAttribution: RoiAndAttributionData;
  filters: DashboardFilters;
  pautaDetails: PautaDetailsData;
  onToggleCampaign: (utmCampaign: string) => void;
}

function fmtUsd(amount: number): string {
  return `$${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function RoiAndAttributionSection({
  filters,
  pautaDetails,
  onToggleCampaign,
}: RoiAndAttributionSectionProps) {
  const crmLeadsByCampaign = useMemo(() => {
    const map = new Map<
      string,
      { total: number; contacted: number; enrolled: number }
    >();
    for (const c of pautaDetails.campaigns) {
      map.set(c.utmCampaign, {
        total: c.totalLeads,
        contacted: c.contacted + c.interested + c.enrolled,
        enrolled: c.enrolled,
      });
    }
    return map;
  }, [pautaDetails.campaigns]);

  // Filter the 5 real Meta Ads Manager campaigns by active dashboard filters
  const visibleMetaCampaigns = useMemo(() => {
    if (filters.origin === "pauta_google" || filters.funnel === "ead") {
      return [];
    }
    return REAL_META_ADS_METRICS.filter((m) => {
      if (
        filters.campaigns.length > 0 &&
        !filters.campaigns.includes(m.utmCampaign)
      ) {
        return false;
      }
      if (
        filters.campus !== "all" &&
        m.campus !== "all" &&
        m.campus !== filters.campus
      ) {
        return false;
      }
      return true;
    });
  }, [filters.origin, filters.funnel, filters.campaigns, filters.campus]);

  const totals = useMemo(() => {
    const totalSpendUsd = visibleMetaCampaigns.reduce(
      (acc, m) => acc + m.spendUsd,
      0
    );
    const totalImpressions = visibleMetaCampaigns.reduce(
      (acc, m) => acc + m.impressions,
      0
    );
    const totalReach = visibleMetaCampaigns.reduce(
      (acc, m) => acc + m.reach,
      0
    );
    const totalDailyBudget = visibleMetaCampaigns.reduce(
      (acc, m) => acc + m.dailyBudgetUsd,
      0
    );
    const totalCrmLeadsFunded = visibleMetaCampaigns.reduce(
      (acc, m) => acc + (crmLeadsByCampaign.get(m.utmCampaign)?.total ?? 0),
      0
    );
    const weightedCpm =
      totalImpressions > 0 ? (totalSpendUsd / totalImpressions) * 1000 : 0;
    const blendedCplCrm =
      totalCrmLeadsFunded > 0 ? totalSpendUsd / totalCrmLeadsFunded : 0;
    const googleSearchLeads =
      crmLeadsByCampaign.get("search_brand_aon_2027")?.total ?? 0;

    return {
      totalSpendUsd,
      totalImpressions,
      totalReach,
      totalDailyBudget,
      totalCrmLeadsFunded,
      weightedCpm,
      blendedCplCrm,
      googleSearchLeads,
    };
  }, [visibleMetaCampaigns, crmLeadsByCampaign]);

  const maxCpl = Math.max(
    1,
    ...visibleMetaCampaigns.map((m) => m.cplMetaUsd)
  );

  return (
    <section
      aria-label="Inversión Meta Ads Manager y Rendimiento por Campaña"
      className="bg-card rounded-3xl p-7 shadow-exec flex flex-col gap-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-noa-soft text-noa-violet flex items-center justify-center shrink-0">
            <span
              className="material-symbols-outlined text-[20px]"
              aria-hidden="true"
            >
              paid
            </span>
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-indigo-deep">
              Inversión Publicitaria y Eficiencia de Pauta (Meta Ads USD)
            </h2>
            <p className="text-xs text-slate-muted mt-0.5">
              Montos reales de Meta Ads Manager (excluye Brand AON y Tácticas Interacción) cruzados con leads de Conecta CRM
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-soft text-emerald-text text-xs font-bold tabular-nums">
            Invertido Meta Ads: {fmtUsd(totals.totalSpendUsd)} USD
          </span>
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-soft text-amber-text text-xs font-semibold tabular-nums">
            <span
              className="material-symbols-outlined text-[14px]"
              aria-hidden="true"
            >
              hourglass_top
            </span>
            Google Search: inversión pendiente
          </span>
        </div>
      </div>

      {/* 4 Executive Media Spend KPI Pills */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-canvas p-4 flex flex-col gap-1">
          <span className="text-[11px] font-semibold text-slate-muted uppercase">
            Monto Gastado Meta Ads
          </span>
          <p className="font-display text-2xl font-extrabold text-navy-exec tabular-nums">
            {fmtUsd(totals.totalSpendUsd)}
          </p>
          <span className="text-[11px] text-slate-sub tabular-nums">
            {visibleMetaCampaigns.length} campañas con inversión · Presup.{" "}
            {fmtUsd(totals.totalDailyBudget)}/día
          </span>
        </div>

        <div className="rounded-2xl bg-canvas p-4 flex flex-col gap-1">
          <span className="text-[11px] font-semibold text-slate-muted uppercase">
            Impresiones y Alcance
          </span>
          <p className="font-display text-2xl font-extrabold text-indigo-deep tabular-nums">
            {totals.totalImpressions.toLocaleString("en-US")}
          </p>
          <span className="text-[11px] text-slate-sub tabular-nums">
            Alcance: {totals.totalReach.toLocaleString("en-US")} · CPM prom.{" "}
            {fmtUsd(totals.weightedCpm)}
          </span>
        </div>

        <div className="rounded-2xl bg-canvas p-4 flex flex-col gap-1">
          <span className="text-[11px] font-semibold text-slate-muted uppercase">
            CPL Real (Gasto / Leads CRM)
          </span>
          <p className="font-display text-2xl font-extrabold text-emerald-text tabular-nums">
            {totals.blendedCplCrm > 0 ? fmtUsd(totals.blendedCplCrm) : "—"}
          </p>
          <span className="text-[11px] text-emerald-text font-semibold tabular-nums">
            {totals.totalCrmLeadsFunded.toLocaleString("en-US")} leads CRM en
            campañas con gasto
          </span>
        </div>

        <div className="rounded-2xl bg-canvas p-4 flex flex-col gap-1">
          <span className="text-[11px] font-semibold text-slate-muted uppercase">
            Google Search · Brand AON
          </span>
          <p className="font-display text-2xl font-extrabold text-noa-violet tabular-nums">
            {totals.googleSearchLeads.toLocaleString("en-US")}{" "}
            <span className="text-sm font-semibold text-slate-sub">leads</span>
          </p>
          <span className="text-[11px] text-amber-text font-semibold tabular-nums">
            search_brand_aon_2027 · falta monto gastado
          </span>
        </div>
      </div>

      {/* 2-Column Deep Dive: Meta Ads Manager Campaigns + CPL & Frequency Efficiency */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left (7 cols): Rendimiento real por Campaña Meta Ads */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          <h3 className="text-xs font-bold text-slate-sub uppercase tracking-wide">
            Rendimiento Meta Ads Manager vs. Leads Conecta CRM
          </h3>

          {visibleMetaCampaigns.length === 0 ? (
            <div className="rounded-2xl bg-canvas p-6 text-xs text-slate-muted">
              No hay inversión Meta Ads cargada para este filtro (en{" "}
              <strong>Admisión EAD</strong> y <strong>Google Search</strong> aún
              está pendiente cargar el monto gastado).
            </div>
          ) : (
            visibleMetaCampaigns.map((camp) => {
              const crm = crmLeadsByCampaign.get(camp.utmCampaign);
              const crmLeads = crm?.total ?? 0;
              const isSelected = filters.campaigns.includes(camp.utmCampaign);
              const pillCls =
                camp.cplMetaUsd <= 2
                  ? "bg-emerald-soft text-emerald-text"
                  : camp.cplMetaUsd <= 5
                  ? "bg-noa-soft text-noa-violet"
                  : "bg-amber-soft text-amber-text";

              return (
                <button
                  key={camp.utmCampaign}
                  type="button"
                  onClick={() => onToggleCampaign(camp.utmCampaign)}
                  className={`rounded-2xl bg-canvas p-4 flex flex-wrap items-center justify-between gap-3 text-left transition cursor-pointer ${
                    isSelected
                      ? "ring-2 ring-noa-violet bg-noa-soft/40"
                      : "hover:bg-surface-soft/80"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-xs font-bold text-indigo-deep font-mono">
                        {camp.utmCampaign}
                      </p>
                      <span className="text-[11px] text-slate-muted">
                        · {camp.label}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-muted tabular-nums mt-1">
                      Gastado: <strong>{fmtUsd(camp.spendUsd)}</strong> · Presup:{" "}
                      {fmtUsd(camp.dailyBudgetUsd)}/día · Impr:{" "}
                      {camp.impressions.toLocaleString("en-US")} · Alcance:{" "}
                      {camp.reach.toLocaleString("en-US")} · Frec:{" "}
                      {camp.frequency.toFixed(2)} · CPM: {fmtUsd(camp.cpmUsd)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="text-xs font-bold text-indigo-deep tabular-nums">
                      {crmLeads.toLocaleString("en-US")} leads CRM
                    </span>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold tabular-nums ${pillCls}`}
                    >
                      CPL {fmtUsd(camp.cplMetaUsd)}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right (5 cols): Comparativa de CPL Meta Ads y Frecuencia */}
        <div className="lg:col-span-5 rounded-2xl bg-canvas p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-slate-sub uppercase tracking-wide">
              Costo por Resultado (CPL) y Frecuencia
            </h3>
            <span className="text-[11px] font-semibold text-slate-muted">
              USD ($) Meta Ads
            </span>
          </div>

          <div className="flex flex-col gap-3.5">
            {visibleMetaCampaigns.map((camp) => {
              const barPct = Math.max(
                10,
                Math.round((camp.cplMetaUsd / maxCpl) * 100)
              );
              const barColor =
                camp.cplMetaUsd <= 2
                  ? "bg-emerald-win"
                  : camp.cplMetaUsd <= 5
                  ? "bg-navy-exec"
                  : camp.cplMetaUsd <= 7
                  ? "bg-amber-cap"
                  : "bg-coral-alert";
              return (
                <div key={camp.utmCampaign} className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs font-semibold text-indigo-deep tabular-nums gap-2">
                    <span className="font-mono truncate">
                      {camp.utmCampaign}
                    </span>
                    <span className="shrink-0">
                      {fmtUsd(camp.cplMetaUsd)} · Frec. {camp.frequency.toFixed(2)}x
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-card overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-xl bg-card p-3.5 flex flex-col gap-1 border border-surface-soft">
            <p className="text-[11px] font-bold text-indigo-deep">
              Pendiente de integración de inversión:
            </p>
            <p className="text-[11px] text-slate-muted leading-relaxed">
              • <strong>Google Search</strong> (<code>search_brand_aon_2027</code>):{" "}
              {totals.googleSearchLeads.toLocaleString("en-US")} leads captados en CRM; falta cargar gasto USD de Google Ads.
              <br />• <strong>Meta Ads EAD</strong> (<code>EAD_*</code>): 2,900+ leads en CRM; falta cargar inversión por carrera EAD.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
