"use client";

import { useState } from "react";
import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  AcademicExplorerItem,
  AcademicTabKey,
  AdvisorFilter,
  AdvisorPerformanceItem,
  ShiftResponseBar,
} from "@/types/dashboard";

interface ShiftsAdvisorsAcademicProps {
  shiftResponse: {
    targetMinutes: number;
    bars: ShiftResponseBar[];
    leftFooterNote: string;
    rightFooterAlert: string;
  };
  advisorRanking: AdvisorPerformanceItem[];
  selectedAdvisor: AdvisorFilter;
  onSelectAdvisor: (advisor: AdvisorFilter) => void;
  academicExplorer: Record<AcademicTabKey, AcademicExplorerItem[]>;
}

const STATUS_BADGE = {
  optima: {
    label: "Carga Óptima",
    cls: "bg-emerald-soft text-emerald-text",
  },
  saturado: {
    label: "Saturado",
    cls: "bg-coral-soft text-coral-text",
  },
  disponible: {
    label: "Disponible",
    cls: "bg-cold-soft text-cold-text",
  },
};

const ACADEMIC_TABS: { key: AcademicTabKey; label: string }[] = [
  { key: "campus", label: "Por Campus (Lima / Juliaca / Tarapoto)" },
  { key: "facultad", label: "Por Facultad" },
  { key: "carrera", label: "Por Carrera" },
];

function formatMinutesShort(minutes: number): string {
  if (!minutes || minutes <= 0) return "—";
  if (minutes < 60) return `${Math.round(minutes)}m`;
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hrs < 24) return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
  const days = Math.floor(hrs / 24);
  const remHrs = hrs % 24;
  return remHrs > 0 ? `${days}d ${remHrs}h` : `${days}d`;
}

export function ShiftsAdvisorsAcademic({
  shiftResponse,
  advisorRanking,
  selectedAdvisor,
  onSelectAdvisor,
  academicExplorer,
}: ShiftsAdvisorsAcademicProps) {
  const [activeTab, setActiveTab] = useState<AcademicTabKey>("campus");
  const academicItems = academicExplorer[activeTab] ?? [];

  return (
    <section
      aria-label="Tiempos por Turno, Capacidad y Desglose Académico"
      className="flex flex-col gap-6"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* 1. Tiempo de Respuesta por Turno vs. Meta (15 min) (5 cols) */}
        <article className="lg:col-span-5 bg-card rounded-3xl p-7 shadow-exec flex flex-col justify-between gap-5 h-full">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-indigo-deep text-balance">
                Tiempo de Respuesta por Turno vs. Meta (
                {shiftResponse.targetMinutes} min)
              </h2>
              <p className="text-xs text-slate-muted mt-0.5">
                Comparativa directa para identificar turnos saturados
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-emerald-soft text-emerald-text text-xs font-semibold tabular-nums shrink-0">
              Meta: {shiftResponse.targetMinutes} min
            </span>
          </div>

          {/* Interactive Recharts Vertical Rounded Bar Chart with Dashed Green 15m Target Line */}
          <div className="relative pt-4 pb-2 px-3 bg-canvas rounded-2xl h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={shiftResponse.bars}
                margin={{ top: 24, right: 16, left: -16, bottom: 12 }}
                barCategoryGap="28%"
              >
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={({ x, y, payload }) => {
                    const bar = shiftResponse.bars.find(
                      (b) => b.label === payload.value
                    );
                    return (
                      <g transform={`translate(${x},${y})`}>
                        <text
                          x={0}
                          y={12}
                          textAnchor="middle"
                          fill="#1E293B"
                          fontSize={11}
                          fontWeight={700}
                        >
                          {payload.value}
                        </text>
                        <text
                          x={0}
                          y={24}
                          textAnchor="middle"
                          fill="#526075"
                          fontSize={10}
                        >
                          {bar?.hours ?? ""}
                        </text>
                      </g>
                    );
                  }}
                />
                <YAxis
                  domain={[0, (dataMax: number) => Math.max(20, Math.ceil(dataMax * 1.25))]}
                  axisLine={false}
                  tickLine={false}
                  hide
                />
                <ReferenceLine
                  y={shiftResponse.targetMinutes}
                  stroke="#10B981"
                  strokeWidth={2}
                  strokeDasharray="6 5"
                  label={{
                    value: `Meta ${shiftResponse.targetMinutes}m`,
                    position: "insideTopRight",
                    fill: "#065F46",
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                />
                <Tooltip
                  cursor={{ fill: "rgba(15, 41, 74, 0.04)", radius: 12 }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const bar = payload[0].payload as ShiftResponseBar;
                    const diff = bar.minutes - bar.targetMinutes;
                    return (
                      <div className="rounded-xl bg-navy-exec text-white px-3 py-2 text-xs shadow-md tabular-nums">
                        <p className="font-bold">
                          Turno {bar.label} ({bar.hours})
                        </p>
                        <p className="mt-0.5">
                          1ra respuesta prom.: <strong>{bar.minutes} min</strong>
                        </p>
                        <p
                          className={
                            diff <= 0 ? "text-emerald-300" : "text-rose-300"
                          }
                        >
                          {diff <= 0
                            ? `Cumple meta (${diff} min)`
                            : `Excede meta (+${diff} min)`}
                        </p>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="minutes" radius={[14, 14, 14, 14]} maxBarSize={56}>
                  {shiftResponse.bars.map((bar) => (
                    <Cell key={bar.id} fill={bar.color} />
                  ))}
                  <LabelList
                    dataKey="minutes"
                    position="top"
                    formatter={(v: number) => formatMinutesShort(v)}
                    style={{
                      fontSize: 12,
                      fontWeight: 800,
                      fill: "#1E293B",
                    }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-sub">
            <span>{shiftResponse.leftFooterNote}</span>
            <span
              className={`font-semibold ${
                (shiftResponse.bars[2]?.minutes ?? 0) <= 15
                  ? "text-emerald-text"
                  : "text-coral-text"
              }`}
            >
              {shiftResponse.rightFooterAlert}
            </span>
          </div>
        </article>

        {/* 2. Ranking de Capacidad y Conversión por Asesor (7 cols) */}
        <article className="lg:col-span-7 bg-card rounded-3xl p-7 shadow-exec flex flex-col justify-between gap-4 h-full">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-indigo-deep">
                Ranking de Capacidad y Conversión
              </h2>
              <p className="text-xs text-slate-muted mt-0.5">
                Asesores UPeU · 1ra respuesta, cadencia 24h / 36h / 72h y carga
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-canvas text-xs font-medium text-slate-sub tabular-nums">
              {advisorRanking.length}{" "}
              {advisorRanking.length === 1
                ? "asesor activo"
                : "asesores activos"}
            </span>
          </div>

          <div className="flex flex-col gap-3 max-h-[360px] overflow-y-auto pr-1">
            {advisorRanking.map((adv) => {
              const badge = STATUS_BADGE[adv.status];
              const isSelected = selectedAdvisor === adv.id;
              return (
                <button
                  key={adv.id}
                  type="button"
                  onClick={() =>
                    onSelectAdvisor(isSelected ? "all" : adv.id)
                  }
                  className={`rounded-2xl bg-canvas p-3.5 flex items-center justify-between gap-3 text-left transition cursor-pointer shrink-0 ${
                    isSelected
                      ? "ring-2 ring-navy-exec/80"
                      : "hover:ring-2 hover:ring-navy-exec/15"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${adv.avatarCls}`}
                    >
                      {adv.initials}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-indigo-deep truncate">
                        {adv.name}
                      </p>
                      <p className="text-[11px] text-slate-muted tabular-nums truncate">
                        {adv.activeLeads} activos · 1ra resp:{" "}
                        {formatMinutesShort(adv.firstRespMin)} · 24/36/72h:{" "}
                        {adv.cadencePct}%
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <p
                        className={`text-xs font-bold tabular-nums ${
                          adv.conversionPct >= 10
                            ? "text-emerald-text"
                            : "text-indigo-deep"
                        }`}
                      >
                        {adv.conversionPct.toFixed(1)}%
                      </p>
                      <p className="text-[10px] text-slate-muted">Inscripción</p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold ${badge.cls}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </article>
      </div>

      {/* 3. Explorador por Campus, Facultad y Carrera (Tabs tipo Píldora) */}
      <article className="bg-card rounded-3xl p-7 shadow-exec flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-indigo-deep">
              Explorador Académico: Pauta vs. Orgánico
            </h2>
            <p className="text-xs text-slate-muted mt-0.5">
              Comparativa visual de volumen y tasa de conversión por sede,
              facultad o carrera
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Explorador Académico"
            className="inline-flex flex-wrap items-center gap-1 bg-canvas p-1.5 rounded-full"
          >
            {ACADEMIC_TABS.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.key)}
                  className={
                    active
                      ? "px-4 py-1.5 rounded-full bg-navy-exec text-white text-xs font-semibold cursor-pointer transition"
                      : "px-4 py-1.5 rounded-full text-slate-sub text-xs font-medium hover:text-indigo-deep cursor-pointer transition"
                  }
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div
          className={`grid grid-cols-1 gap-5 ${
            academicItems.length === 1
              ? "md:grid-cols-1"
              : academicItems.length === 2
              ? "md:grid-cols-2"
              : "md:grid-cols-3"
          }`}
        >
          {academicItems.map((item) => {
            const total = Math.max(1, item.pauta + item.organico);
            const pautaPct = Math.round((item.pauta / total) * 100);
            const orgPct = 100 - pautaPct;
            return (
              <div
                key={item.id}
                className="rounded-2xl bg-canvas p-5 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-bold text-indigo-deep">
                    {item.title}
                  </p>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-soft text-emerald-text text-[11px] font-bold tabular-nums shrink-0">
                    {item.conversionPct.toFixed(1)}%
                  </span>
                </div>
                <div className="w-full h-3 rounded-full bg-card overflow-hidden flex">
                  <div
                    className="bg-navy-exec h-full transition-all duration-500"
                    style={{ width: `${pautaPct}%` }}
                    title={`Pauta: ${pautaPct}%`}
                  />
                  <div
                    className="bg-emerald-win h-full transition-all duration-500"
                    style={{ width: `${orgPct}%` }}
                    title={`Orgánico: ${orgPct}%`}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-sub tabular-nums gap-2">
                  <span>Pauta: {item.pauta.toLocaleString("en-US")}</span>
                  <span>Orgánico: {item.organico.toLocaleString("en-US")}</span>
                  <strong className="text-indigo-deep">
                    {item.enrolled.toLocaleString("en-US")} insc.
                  </strong>
                </div>
              </div>
            );
          })}
        </div>
      </article>
    </section>
  );
}
