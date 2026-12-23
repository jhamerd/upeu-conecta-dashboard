"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  DailyLeadBreakdownRow,
  FunnelFilter,
} from "@/types/dashboard";

interface DailyLeadsSectionProps {
  dailyBreakdown: DailyLeadBreakdownRow[];
  selectedFunnel: FunnelFilter;
  selectedCampaigns: string[];
  onSelectFunnel: (funnel: FunnelFilter) => void;
  onToggleCampaign: (utmCampaign: string) => void;
}

type ChartMode = "funnel" | "campaign_type";
type WindowOption = "14" | "30" | "all";
type DetailTab = "day_detail" | "daily_table";

const CAMPAIGN_TYPE_BADGE: Record<string, string> = {
  "Meta Pregrado": "bg-cold-soft text-navy-exec",
  "Meta EAD": "bg-noa-soft text-noa-violet",
  "Google Search": "bg-emerald-soft text-emerald-text",
  Otro: "bg-canvas text-slate-sub",
};

export function DailyLeadsSection({
  dailyBreakdown,
  selectedFunnel,
  selectedCampaigns,
  onSelectFunnel,
  onToggleCampaign,
}: DailyLeadsSectionProps) {
  const [chartMode, setChartMode] = useState<ChartMode>("funnel");
  const [windowOption, setWindowOption] = useState<WindowOption>("30");
  const [detailTab, setDetailTab] = useState<DetailTab>("day_detail");
  const [selectedDateIso, setSelectedDateIso] = useState<string | null>(null);

  const visibleDays = useMemo(() => {
    if (windowOption === "all") return dailyBreakdown;
    const n = windowOption === "14" ? 14 : 30;
    return dailyBreakdown.slice(-n);
  }, [dailyBreakdown, windowOption]);

  const activeDay = useMemo(() => {
    if (dailyBreakdown.length === 0) return null;
    if (selectedDateIso) {
      const found = dailyBreakdown.find((d) => d.dateIso === selectedDateIso);
      if (found) return found;
    }
    return dailyBreakdown[dailyBreakdown.length - 1];
  }, [dailyBreakdown, selectedDateIso]);

  const activeDayIndex = useMemo(() => {
    if (!activeDay) return -1;
    return dailyBreakdown.findIndex((d) => d.dateIso === activeDay.dateIso);
  }, [dailyBreakdown, activeDay]);

  const summary = useMemo(() => {
    const daysCount = dailyBreakdown.length;
    if (daysCount === 0) {
      return {
        daysCount: 0,
        totalLeads: 0,
        totalPregrado: 0,
        totalEad: 0,
        pregradoPct: 0,
        eadPct: 0,
        avgPerDay: 0,
        avgPregradoPerDay: 0,
        avgEadPerDay: 0,
        peakDay: null as DailyLeadBreakdownRow | null,
        latestDay: null as DailyLeadBreakdownRow | null,
        prevDayDelta: null as number | null,
        totalMetaPregrado: 0,
        totalMetaEad: 0,
        totalGoogleSearch: 0,
      };
    }

    let totalLeads = 0;
    let totalPregrado = 0;
    let totalEad = 0;
    let totalMetaPregrado = 0;
    let totalMetaEad = 0;
    let totalGoogleSearch = 0;
    let peakDay = dailyBreakdown[0];

    for (const d of dailyBreakdown) {
      totalLeads += d.total;
      totalPregrado += d.pregrado;
      totalEad += d.ead;
      totalMetaPregrado += d.metaPregrado;
      totalMetaEad += d.metaEad;
      totalGoogleSearch += d.googleSearch;
      if (d.total > peakDay.total) peakDay = d;
    }

    const latestDay = dailyBreakdown[daysCount - 1];
    const prevDay = daysCount >= 2 ? dailyBreakdown[daysCount - 2] : null;
    const prevDayDelta = prevDay ? latestDay.total - prevDay.total : null;

    return {
      daysCount,
      totalLeads,
      totalPregrado,
      totalEad,
      pregradoPct:
        totalLeads > 0 ? Math.round((totalPregrado / totalLeads) * 1000) / 10 : 0,
      eadPct:
        totalLeads > 0 ? Math.round((totalEad / totalLeads) * 1000) / 10 : 0,
      avgPerDay: Math.round((totalLeads / daysCount) * 10) / 10,
      avgPregradoPerDay: Math.round((totalPregrado / daysCount) * 10) / 10,
      avgEadPerDay: Math.round((totalEad / daysCount) * 10) / 10,
      peakDay,
      latestDay,
      prevDayDelta,
      totalMetaPregrado,
      totalMetaEad,
      totalGoogleSearch,
    };
  }, [dailyBreakdown]);

  const reversedDays = useMemo(
    () => [...dailyBreakdown].reverse(),
    [dailyBreakdown]
  );

  const handlePrevDay = () => {
    if (activeDayIndex > 0) {
      setSelectedDateIso(dailyBreakdown[activeDayIndex - 1].dateIso);
    }
  };

  const handleNextDay = () => {
    if (activeDayIndex >= 0 && activeDayIndex < dailyBreakdown.length - 1) {
      setSelectedDateIso(dailyBreakdown[activeDayIndex + 1].dateIso);
    }
  };

  return (
    <section
      aria-label="Leads Diarios por Embudo y Tipo de Campaña"
      className="bg-card rounded-3xl p-7 shadow-exec flex flex-col gap-6"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-cold-soft text-navy-exec flex items-center justify-center shrink-0">
            <span
              className="material-symbols-outlined text-[20px]"
              aria-hidden="true"
            >
              calendar_today
            </span>
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base font-bold text-indigo-deep">
                Leads Diarios · Pregrado vs. EAD y por Tipo de Campaña
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-canvas text-[11px] font-semibold text-slate-sub tabular-nums">
                {summary.daysCount} días con ingresos · Hora Perú (-05)
              </span>
            </div>
            <p className="text-xs text-slate-muted mt-0.5">
              Volumen diario exacto de llegada por embudo y tipo de campaña. Haz
              clic en cualquier barra o fila para ver las campañas UTM de ese día.
            </p>
          </div>
        </div>

        {/* Mode + Window Switchers */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center bg-canvas p-1 rounded-full">
            <button
              type="button"
              onClick={() => setChartMode("funnel")}
              className={
                chartMode === "funnel"
                  ? "px-3 py-1 rounded-full bg-card text-navy-exec text-xs font-semibold shadow-sm cursor-pointer transition"
                  : "px-3 py-1 rounded-full text-slate-sub text-xs font-medium hover:text-indigo-deep cursor-pointer transition"
              }
            >
              Pregrado vs. EAD
            </button>
            <button
              type="button"
              onClick={() => setChartMode("campaign_type")}
              className={
                chartMode === "campaign_type"
                  ? "px-3 py-1 rounded-full bg-card text-navy-exec text-xs font-semibold shadow-sm cursor-pointer transition"
                  : "px-3 py-1 rounded-full text-slate-sub text-xs font-medium hover:text-indigo-deep cursor-pointer transition"
              }
            >
              Por Tipo de Campaña
            </button>
          </div>

          {dailyBreakdown.length > 14 && (
            <div className="inline-flex items-center bg-canvas p-1 rounded-full">
              {(
                [
                  { id: "14", label: "14d" },
                  { id: "30", label: "30d" },
                  { id: "all", label: "Todo" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setWindowOption(opt.id)}
                  className={
                    windowOption === opt.id
                      ? "px-2.5 py-1 rounded-full bg-navy-exec text-white text-[11px] font-semibold cursor-pointer transition"
                      : "px-2.5 py-1 rounded-full text-slate-sub text-[11px] font-medium hover:text-indigo-deep cursor-pointer transition"
                  }
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 4 Mini Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Latest Day */}
        <div className="rounded-2xl bg-canvas p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-slate-sub uppercase tracking-wide">
              Último día ({summary.latestDay?.dateLabel ?? "—"})
            </span>
            {summary.prevDayDelta !== null && (
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${
                  summary.prevDayDelta >= 0
                    ? "bg-emerald-soft text-emerald-text"
                    : "bg-coral-soft text-coral-text"
                }`}
              >
                {summary.prevDayDelta >= 0 ? "+" : ""}
                {summary.prevDayDelta} vs. día ant.
              </span>
            )}
          </div>
          <p className="font-display text-2xl font-extrabold text-navy-exec tabular-nums">
            {(summary.latestDay?.total ?? 0).toLocaleString("en-US")}{" "}
            <span className="text-xs font-semibold text-slate-muted">leads</span>
          </p>
          <p className="text-[11px] text-slate-sub tabular-nums">
            Pregrado:{" "}
            <strong className="text-navy-exec">
              {summary.latestDay?.pregrado ?? 0}
            </strong>{" "}
            · EAD:{" "}
            <strong className="text-noa-violet">
              {summary.latestDay?.ead ?? 0}
            </strong>
          </p>
        </div>

        {/* Card 2: Daily Average + Peak */}
        <div className="rounded-2xl bg-canvas p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-slate-sub uppercase tracking-wide">
              Promedio Diario
            </span>
            <span className="px-2 py-0.5 rounded-full bg-card text-[11px] font-semibold text-indigo-deep tabular-nums">
              Pico: {summary.peakDay?.total ?? 0}
            </span>
          </div>
          <p className="font-display text-2xl font-extrabold text-indigo-deep tabular-nums">
            {summary.avgPerDay.toLocaleString("en-US")}{" "}
            <span className="text-xs font-semibold text-slate-muted">
              leads/día
            </span>
          </p>
          <p className="text-[11px] text-slate-sub tabular-nums">
            Día pico:{" "}
            <strong className="text-indigo-deep">
              {summary.peakDay
                ? `${summary.peakDay.weekdayLabel} ${summary.peakDay.dateLabel}`
                : "—"}
            </strong>
          </p>
        </div>

        {/* Card 3: Pregrado Pauta Digital (clickable to filter) */}
        <button
          type="button"
          onClick={() =>
            onSelectFunnel(
              selectedFunnel === "pregrado_digital" ? "all" : "pregrado_digital"
            )
          }
          className={`text-left rounded-2xl p-4 flex flex-col justify-between gap-2 transition cursor-pointer ${
            selectedFunnel === "pregrado_digital"
              ? "bg-cold-soft ring-2 ring-navy-exec/40"
              : "bg-canvas hover:bg-surface-soft/70"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-navy-exec uppercase tracking-wide flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-navy-exec" />
              Pregrado Pauta Digital
            </span>
            <span className="px-2 py-0.5 rounded-full bg-card text-[11px] font-bold text-navy-exec tabular-nums">
              {summary.pregradoPct}%
            </span>
          </div>
          <p className="font-display text-2xl font-extrabold text-navy-exec tabular-nums">
            {summary.totalPregrado.toLocaleString("en-US")}
          </p>
          <p className="text-[11px] text-slate-sub tabular-nums">
            Promedio:{" "}
            <strong className="text-navy-exec">
              {summary.avgPregradoPerDay}/día
            </strong>{" "}
            · Meta {summary.totalMetaPregrado.toLocaleString("en-US")} · Search{" "}
            {summary.totalGoogleSearch.toLocaleString("en-US")}
          </p>
        </button>

        {/* Card 4: Admisión EAD (clickable to filter) */}
        <button
          type="button"
          onClick={() =>
            onSelectFunnel(selectedFunnel === "ead" ? "all" : "ead")
          }
          className={`text-left rounded-2xl p-4 flex flex-col justify-between gap-2 transition cursor-pointer ${
            selectedFunnel === "ead"
              ? "bg-noa-soft ring-2 ring-noa-violet/40"
              : "bg-canvas hover:bg-surface-soft/70"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-noa-violet uppercase tracking-wide flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-noa-violet" />
              Admisión EAD
            </span>
            <span className="px-2 py-0.5 rounded-full bg-card text-[11px] font-bold text-noa-violet tabular-nums">
              {summary.eadPct}%
            </span>
          </div>
          <p className="font-display text-2xl font-extrabold text-noa-violet tabular-nums">
            {summary.totalEad.toLocaleString("en-US")}
          </p>
          <p className="text-[11px] text-slate-sub tabular-nums">
            Promedio:{" "}
            <strong className="text-noa-violet">
              {summary.avgEadPerDay}/día
            </strong>{" "}
            · Meta EAD {summary.totalMetaEad.toLocaleString("en-US")}
          </p>
        </button>
      </div>

      {/* Main Split: Chart (Left 7 cols) + Daily Campaign Breakdown (Right 5 cols) */}
      {dailyBreakdown.length === 0 ? (
        <div className="rounded-2xl bg-canvas p-8 text-center text-xs text-slate-muted">
          No hay leads diarios registrados para los filtros seleccionados.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: Stacked Daily Bar Chart */}
          <div className="lg:col-span-7 rounded-2xl bg-canvas/70 p-4 sm:p-5 flex flex-col justify-between gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-sub">
                {chartMode === "funnel" ? (
                  <>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-navy-exec" />
                      Pregrado Pauta Digital
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-noa-violet" />
                      Admisión EAD
                    </span>
                  </>
                ) : (
                  <>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-navy-exec" />
                      Meta Pregrado
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-noa-violet" />
                      Meta EAD
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-emerald-win" />
                      Google Search
                    </span>
                  </>
                )}
              </div>
              <span className="text-[11px] text-slate-muted">
                Clic en una barra para inspeccionar campañas del día
              </span>
            </div>

            <div className="w-full h-[270px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={visibleDays}
                  margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                  onClick={(state) => {
                    const idx =
                      typeof state?.activeTooltipIndex === "number"
                        ? state.activeTooltipIndex
                        : -1;
                    if (idx >= 0 && visibleDays[idx]) {
                      setSelectedDateIso(visibleDays[idx].dateIso);
                      setDetailTab("day_detail");
                    }
                  }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#E2E8F0"
                  />
                  <XAxis
                    dataKey="dateLabel"
                    tick={{ fontSize: 10, fill: "#64748B" }}
                    axisLine={false}
                    tickLine={false}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: "#64748B" }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(15, 41, 74, 0.06)" }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload as DailyLeadBreakdownRow;
                      return (
                        <div className="rounded-2xl bg-navy-exec text-white px-3.5 py-2.5 shadow-xl text-[11px] flex flex-col gap-1.5 min-w-[200px]">
                          <div className="flex items-center justify-between gap-3 border-b border-white/15 pb-1">
                            <span className="font-bold">
                              {d.weekdayLabel} {d.dateLabel} ({d.dateIso})
                            </span>
                            <span className="font-extrabold text-emerald-300 tabular-nums">
                              {d.total} leads
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 tabular-nums">
                            <span className="text-white/75">Pregrado:</span>
                            <span className="text-right font-semibold">
                              {d.pregrado}
                            </span>
                            <span className="text-white/75">EAD:</span>
                            <span className="text-right font-semibold text-violet-300">
                              {d.ead}
                            </span>
                            <span className="text-white/75">Meta Pregrado:</span>
                            <span className="text-right font-semibold">
                              {d.metaPregrado}
                            </span>
                            <span className="text-white/75">Meta EAD:</span>
                            <span className="text-right font-semibold">
                              {d.metaEad}
                            </span>
                            <span className="text-white/75">Google Search:</span>
                            <span className="text-right font-semibold text-emerald-300">
                              {d.googleSearch}
                            </span>
                          </div>
                          {d.campaigns[0] && (
                            <p className="text-[10px] text-white/70 border-t border-white/15 pt-1 truncate">
                              Top: {d.campaigns[0].utmCampaign} (
                              {d.campaigns[0].count})
                            </p>
                          )}
                        </div>
                      );
                    }}
                  />
                  {chartMode === "funnel" ? (
                    <>
                      <Bar
                        dataKey="pregrado"
                        name="Pregrado Pauta Digital"
                        stackId="daily"
                        fill="#0F294A"
                        radius={[0, 0, 0, 0]}
                        className="cursor-pointer"
                      />
                      <Bar
                        dataKey="ead"
                        name="Admisión EAD"
                        stackId="daily"
                        fill="#7C3AED"
                        radius={[6, 6, 0, 0]}
                        className="cursor-pointer"
                      />
                    </>
                  ) : (
                    <>
                      <Bar
                        dataKey="metaPregrado"
                        name="Meta Pregrado"
                        stackId="daily"
                        fill="#0F294A"
                        className="cursor-pointer"
                      />
                      <Bar
                        dataKey="metaEad"
                        name="Meta EAD"
                        stackId="daily"
                        fill="#7C3AED"
                        className="cursor-pointer"
                      />
                      <Bar
                        dataKey="googleSearch"
                        name="Google Search"
                        stackId="daily"
                        fill="#10B981"
                        radius={[6, 6, 0, 0]}
                        className="cursor-pointer"
                      />
                    </>
                  )}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Right: Day Inspector & Day-by-Day Table */}
          <div className="lg:col-span-5 rounded-2xl bg-canvas/70 p-4 sm:p-5 flex flex-col gap-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center bg-card p-1 rounded-full shadow-sm">
                <button
                  type="button"
                  onClick={() => setDetailTab("day_detail")}
                  className={
                    detailTab === "day_detail"
                      ? "px-3 py-1 rounded-full bg-navy-exec text-white text-[11px] font-semibold cursor-pointer transition"
                      : "px-3 py-1 rounded-full text-slate-sub text-[11px] font-medium hover:text-indigo-deep cursor-pointer transition"
                  }
                >
                  Campañas del día
                </button>
                <button
                  type="button"
                  onClick={() => setDetailTab("daily_table")}
                  className={
                    detailTab === "daily_table"
                      ? "px-3 py-1 rounded-full bg-navy-exec text-white text-[11px] font-semibold cursor-pointer transition"
                      : "px-3 py-1 rounded-full text-slate-sub text-[11px] font-medium hover:text-indigo-deep cursor-pointer transition"
                  }
                >
                  Tabla día por día ({dailyBreakdown.length})
                </button>
              </div>

              {detailTab === "day_detail" && activeDay && (
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handlePrevDay}
                    disabled={activeDayIndex <= 0}
                    aria-label="Día anterior"
                    className="w-7 h-7 rounded-full bg-card text-indigo-deep hover:bg-navy-exec hover:text-white disabled:opacity-35 disabled:hover:bg-card disabled:hover:text-indigo-deep flex items-center justify-center transition cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      chevron_left
                    </span>
                  </button>
                  <span className="px-2.5 py-1 rounded-full bg-card text-[11px] font-bold text-indigo-deep tabular-nums">
                    {activeDay.weekdayLabel} {activeDay.dateLabel}
                  </span>
                  <button
                    type="button"
                    onClick={handleNextDay}
                    disabled={
                      activeDayIndex < 0 ||
                      activeDayIndex >= dailyBreakdown.length - 1
                    }
                    aria-label="Día siguiente"
                    className="w-7 h-7 rounded-full bg-card text-indigo-deep hover:bg-navy-exec hover:text-white disabled:opacity-35 disabled:hover:bg-card disabled:hover:text-indigo-deep flex items-center justify-center transition cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      chevron_right
                    </span>
                  </button>
                </div>
              )}
            </div>

            {detailTab === "day_detail" && activeDay ? (
              <div className="flex flex-col gap-3 flex-1 min-h-0">
                {/* Day Summary Chips */}
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold tabular-nums">
                  <span className="px-2.5 py-1 rounded-full bg-navy-exec text-white">
                    Total: {activeDay.total}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-cold-soft text-navy-exec">
                    Pregrado: {activeDay.pregrado}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-noa-soft text-noa-violet">
                    EAD: {activeDay.ead}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-soft text-emerald-text">
                    Search: {activeDay.googleSearch}
                  </span>
                </div>

                {/* Campaign Breakdown List for Selected Day */}
                <div className="flex flex-col gap-2 max-h-[215px] overflow-y-auto pr-1">
                  {activeDay.campaigns.map((camp) => {
                    const sharePct =
                      activeDay.total > 0
                        ? Math.round((camp.count / activeDay.total) * 100)
                        : 0;
                    const isSelected = selectedCampaigns.includes(
                      camp.utmCampaign
                    );
                    const badgeCls =
                      CAMPAIGN_TYPE_BADGE[camp.campaignType] ??
                      CAMPAIGN_TYPE_BADGE.Otro;

                    return (
                      <button
                        key={`${camp.utmCampaign}-${camp.funnelCode}-${camp.platform}`}
                        type="button"
                        onClick={() => {
                          if (camp.utmCampaign !== "Sin campaña UTM") {
                            onToggleCampaign(camp.utmCampaign);
                          }
                        }}
                        className={`w-full text-left rounded-xl p-2.5 transition flex flex-col gap-1.5 cursor-pointer ${
                          isSelected
                            ? "bg-noa-soft/75 ring-1 ring-noa-violet/40"
                            : "bg-card hover:bg-white shadow-xs"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${badgeCls}`}
                            >
                              {camp.campaignType}
                            </span>
                            <span
                              className="text-xs font-semibold text-indigo-deep truncate"
                              title={camp.utmCampaign}
                            >
                              {camp.utmCampaign}
                            </span>
                          </div>
                          <span className="text-xs font-extrabold text-navy-exec tabular-nums shrink-0">
                            {camp.count}{" "}
                            <span className="text-[10px] font-medium text-slate-muted">
                              ({sharePct}%)
                            </span>
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-canvas overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              camp.campaignType === "Meta EAD"
                                ? "bg-noa-violet"
                                : camp.campaignType === "Google Search"
                                ? "bg-emerald-win"
                                : "bg-navy-exec"
                            }`}
                            style={{ width: `${Math.max(4, sharePct)}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* Day-by-Day Table */
              <div className="max-h-[260px] overflow-y-auto rounded-xl bg-card border border-surface-soft">
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead className="sticky top-0 bg-canvas text-slate-sub uppercase text-[10px] font-bold">
                    <tr>
                      <th className="py-2 px-2.5">Fecha</th>
                      <th className="py-2 px-2 text-right">Total</th>
                      <th className="py-2 px-2 text-right text-navy-exec">
                        Pre
                      </th>
                      <th className="py-2 px-2 text-right text-noa-violet">
                        EAD
                      </th>
                      <th className="py-2 px-2 text-right text-emerald-text">
                        Search
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-soft tabular-nums">
                    {reversedDays.map((d) => {
                      const isCurrent = activeDay?.dateIso === d.dateIso;
                      return (
                        <tr
                          key={d.dateIso}
                          onClick={() => {
                            setSelectedDateIso(d.dateIso);
                            setDetailTab("day_detail");
                          }}
                          className={`cursor-pointer transition ${
                            isCurrent
                              ? "bg-noa-soft/50 font-semibold"
                              : "hover:bg-canvas/80"
                          }`}
                        >
                          <td className="py-1.5 px-2.5 whitespace-nowrap text-indigo-deep">
                            <span className="text-slate-muted mr-1">
                              {d.weekdayLabel}
                            </span>
                            {d.dateLabel}
                          </td>
                          <td className="py-1.5 px-2 text-right font-bold text-indigo-deep">
                            {d.total}
                          </td>
                          <td className="py-1.5 px-2 text-right text-navy-exec">
                            {d.pregrado}
                          </td>
                          <td className="py-1.5 px-2 text-right text-noa-violet">
                            {d.ead}
                          </td>
                          <td className="py-1.5 px-2 text-right text-emerald-text">
                            {d.googleSearch}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
