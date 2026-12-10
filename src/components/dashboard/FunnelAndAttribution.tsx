"use client";

import { useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type {
  ChannelAttributionData,
  FunnelDataView,
  FunnelFilter,
  FunnelStage,
} from "@/types/dashboard";

interface FunnelAndAttributionProps {
  funnel: FunnelDataView;
  channelAttribution: ChannelAttributionData;
  selectedFunnel: FunnelFilter;
  onSelectFunnel: (funnel: FunnelFilter) => void;
}

const QUICK_FUNNEL_PILLS: { key: FunnelFilter; label: string }[] = [
  { key: "all", label: "Todos" },
  { key: "pregrado_digital", label: "Pregrado Digital" },
  { key: "ead", label: "EAD" },
  { key: "cyber_posgrado", label: "Cyber Posgrado" },
];

const CHANNEL_TEXT_CLS = {
  emerald: "text-emerald-text",
  navy: "text-navy-exec",
  noa: "text-noa-violet",
  amber: "text-amber-text",
};

export function FunnelAndAttribution({
  funnel,
  channelAttribution,
  selectedFunnel,
  onSelectFunnel,
}: FunnelAndAttributionProps) {
  const [hoveredStage, setHoveredStage] = useState<FunnelStage | null>(null);

  const maxCount = Math.max(1, funnel.stages[0]?.count ?? 1);

  const rawDonutData = [
    {
      name: "Pauta Digital",
      value: channelAttribution.pautaLeads,
      pct: channelAttribution.pautaSharePct,
      conv: channelAttribution.pautaConversionPct,
      color: "#0F294A",
    },
    {
      name: "Orgánico",
      value: channelAttribution.organicoLeads,
      pct: channelAttribution.organicoSharePct,
      conv: channelAttribution.organicoConversionPct,
      color: "#10B981",
    },
  ].filter((d) => d.value > 0);

  const donutData =
    rawDonutData.length > 0
      ? rawDonutData
      : [
          {
            name: "Sin datos",
            value: 1,
            pct: 0,
            conv: 0,
            color: "#E2E8F0",
          },
        ];

  return (
    <section
      aria-label="Visualización Central"
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
    >
      {/* Izquierda (7 cols): Gráfico Real de Embudo Dinámico (Smooth Trapezoid SVG) */}
      <article className="lg:col-span-7 bg-card rounded-3xl p-7 shadow-exec flex flex-col justify-between gap-5 h-full">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="font-display text-base font-bold text-indigo-deep">
                Embudo Dinámico de Conversión
              </h2>
              <span className="px-3 py-0.5 rounded-full bg-noa-soft text-noa-violet text-xs font-semibold">
                {funnel.badge}
              </span>
            </div>
            <p className="text-xs text-slate-muted mt-1">{funnel.desc}</p>
          </div>

          {/* Quick Switcher Pills */}
          <div className="inline-flex flex-wrap items-center gap-1 bg-canvas p-1.5 rounded-full">
            {QUICK_FUNNEL_PILLS.map((pill) => {
              const active = selectedFunnel === pill.key;
              return (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => onSelectFunnel(pill.key)}
                  className={
                    active
                      ? "px-3 py-1 rounded-full bg-card text-navy-exec text-xs font-semibold shadow-sm cursor-pointer transition"
                      : "px-3 py-1 rounded-full text-slate-sub text-xs font-medium hover:text-indigo-deep cursor-pointer transition"
                  }
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Smooth Trapezoid SVG Funnel Container */}
        <div className="w-full flex flex-col gap-2 relative">
          {funnel.stages.map((st, idx) => {
            const topRatio = Math.max(0.24, st.count / maxCount);
            const nextCount = funnel.stages[idx + 1]
              ? funnel.stages[idx + 1].count
              : st.count * 0.85;
            const botRatio = Math.max(0.2, nextCount / maxCount);
            const x1 = (1 - topRatio) * 50;
            const x2 = 100 - x1;
            const x3 = 100 - (1 - botRatio) * 50;
            const x4 = (1 - botRatio) * 50;
            const isHovered = hoveredStage?.id === st.id;

            return (
              <div
                key={st.id}
                onMouseEnter={() => setHoveredStage(st)}
                onMouseLeave={() => setHoveredStage(null)}
                className={`grid grid-cols-12 items-center gap-3 rounded-xl px-2 py-1 -mx-2 transition-colors cursor-default ${
                  isHovered ? "bg-canvas/90" : ""
                }`}
              >
                <div
                  className="col-span-5 text-xs font-medium text-indigo-deep truncate"
                  title={st.name}
                >
                  {st.name}
                </div>
                <div className="col-span-4 h-7 flex items-center">
                  <svg
                    className="w-full h-full"
                    viewBox="0 0 100 28"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      d={`M ${x1},1 L ${x2},1 C ${x2},10 ${x3},18 ${x3},27 L ${x4},27 C ${x4},18 ${x1},10 ${x1},1 Z`}
                      fill={st.color}
                      fillOpacity={isHovered ? 1 : 0.88}
                      className="transition-all duration-300"
                    />
                  </svg>
                </div>
                <div className="col-span-3 flex items-center justify-end gap-2 text-xs tabular-nums">
                  <span className="font-bold text-indigo-deep">
                    {st.count.toLocaleString("en-US")}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-canvas text-slate-sub font-semibold text-[11px]">
                    {st.pct}
                  </span>
                  <span className="text-[11px] text-slate-muted hidden sm:inline">
                    {st.days}
                  </span>
                </div>
              </div>
            );
          })}

          {/* Subtle interactive stage inspector bar */}
          <div className="mt-1 min-h-[28px] rounded-xl bg-canvas/80 px-3.5 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-sub tabular-nums">
            {hoveredStage ? (
              <>
                <span className="font-semibold text-indigo-deep">
                  {hoveredStage.name}
                </span>
                <span>
                  Retención acumulada: <strong>{hoveredStage.pct}</strong> ·
                  Paso anterior:{" "}
                  <strong>
                    {(hoveredStage.stepConversionPct ?? 100).toFixed(1)}%
                  </strong>{" "}
                  · Estancia prom.: <strong>{hoveredStage.days}</strong>
                </span>
              </>
            ) : (
              <span>
                Pasa el cursor sobre cualquier fase del embudo para inspeccionar
                la retención paso a paso y tiempos de ciclo.
              </span>
            )}
          </div>
        </div>

        {/* Bottom Exit Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <span className="text-xs text-slate-muted font-medium">
            Salidas fuera de ciclo activo:
          </span>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-soft text-amber-text text-xs font-semibold tabular-nums">
              <span
                className="material-symbols-outlined text-[15px]"
                aria-hidden="true"
              >
                event_repeat
              </span>
              Próxima Convocatoria:{" "}
              <strong>{funnel.nextConv.toLocaleString("en-US")}</strong>
            </span>
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-canvas text-slate-sub text-xs font-semibold tabular-nums">
              <span
                className="material-symbols-outlined text-[15px]"
                aria-hidden="true"
              >
                block
              </span>
              Descartado / No califica:{" "}
              <strong>{funnel.discarded.toLocaleString("en-US")}</strong>
            </span>
          </div>
        </div>
      </article>

      {/* Derecha (5 cols): Atribución de Canales (Donut Chart + Barras Redondeadas) */}
      <article className="lg:col-span-5 bg-card rounded-3xl p-7 shadow-exec flex flex-col justify-between gap-5 h-full">
        <div>
          <h2 className="font-display text-base font-bold text-indigo-deep">
            Atribución de Canales
          </h2>
          <p className="text-xs text-slate-muted mt-1">
            Participación Pauta Digital vs. Orgánico y tasa real de conversión
          </p>
        </div>

        {/* Interactive Recharts Donut Chart */}
        <div className="flex items-center justify-center gap-6 py-1">
          <div className="relative w-36 h-36 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={donutData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={44}
                  outerRadius={60}
                  startAngle={90}
                  endAngle={-270}
                  paddingAngle={donutData.length > 1 ? 3 : 0}
                  cornerRadius={8}
                  stroke="none"
                >
                  {donutData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload as (typeof donutData)[number];
                    return (
                      <div className="rounded-xl bg-navy-exec text-white px-3 py-2 text-[11px] shadow-md tabular-nums">
                        <p className="font-bold">{d.name}</p>
                        <p>
                          {d.value.toLocaleString("en-US")} leads ({d.pct}%)
                        </p>
                        <p className="text-emerald-300">{d.conv}% conv.</p>
                      </div>
                    );
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-display text-xl font-extrabold text-indigo-deep tabular-nums">
                {channelAttribution.totalLeads.toLocaleString("en-US")}
              </span>
              <span className="text-[11px] font-medium text-slate-muted">
                Total Leads
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-3 h-3 rounded-full bg-navy-exec shrink-0" />
              <div>
                <p className="text-xs font-semibold text-indigo-deep tabular-nums">
                  Pauta Digital · {channelAttribution.pautaSharePct}%
                </p>
                <p className="text-[11px] text-slate-muted tabular-nums">
                  {channelAttribution.pautaLeads.toLocaleString("en-US")} leads
                  · {channelAttribution.pautaConversionPct}% conv.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="w-3 h-3 rounded-full bg-emerald-win shrink-0" />
              <div>
                <p className="text-xs font-semibold text-indigo-deep tabular-nums">
                  Orgánico · {channelAttribution.organicoSharePct}%
                </p>
                <p className="text-[11px] text-slate-muted tabular-nums">
                  {channelAttribution.organicoLeads.toLocaleString("en-US")}{" "}
                  leads · {channelAttribution.organicoConversionPct}% conv.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Rounded Horizontal Conversion Bars */}
        <div className="flex flex-col gap-2.5 pt-2">
          {channelAttribution.channels.map((ch) => (
            <div
              key={ch.id}
              className="flex flex-col gap-1.5 group"
              title={`${ch.name}: ${ch.leads.toLocaleString("en-US")} leads (${ch.conversionPct}% conversión)`}
            >
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="font-medium text-indigo-deep truncate">
                  {ch.name}
                </span>
                <span
                  className={`font-semibold tabular-nums shrink-0 ${CHANNEL_TEXT_CLS[ch.textTone]}`}
                >
                  {ch.conversionPct.toFixed(1)}% conv.
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-canvas overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${ch.barWidthPct}%`,
                    backgroundColor: ch.color,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </article>
    </section>
  );
}
