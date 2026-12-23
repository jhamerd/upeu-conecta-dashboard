"use client";

import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import type { KpiSummary, SparklinePoint } from "@/types/dashboard";

interface KpiGridProps {
  kpis: KpiSummary;
}

function MiniSparkline({
  data,
  color,
  gradientId,
  unit = "",
}: {
  data: SparklinePoint[];
  color: string;
  gradientId: string;
  unit?: string;
}) {
  return (
    <div className="w-28 h-12 shrink-0">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 4, right: 2, left: 2, bottom: 2 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.25} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Tooltip
            cursor={{ stroke: color, strokeWidth: 1, strokeDasharray: "3 3" }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const point = payload[0].payload as SparklinePoint;
              return (
                <div className="rounded-xl bg-navy-exec text-white px-2.5 py-1 text-[11px] font-semibold shadow-md tabular-nums">
                  {point.label}: {point.value.toLocaleString("en-US")}
                  {unit}
                </div>
              );
            }}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2.4}
            fill={`url(#${gradientId})`}
            dot={false}
            activeDot={{ r: 3.5, fill: color, stroke: "#FFFFFF", strokeWidth: 1.5 }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function CapacityRadialGauge({ pct }: { pct: number }) {
  const clamped = Math.max(0, Math.min(100, pct));
  const radius = 38;
  const circumference = Math.PI * radius; // Semi-circle arc length (~119.38)
  const dashOffset = circumference * (1 - clamped / 100);
  const strokeColor =
    clamped > 88 ? "#F43F5E" : clamped >= 82 ? "#F59E0B" : "#10B981";

  return (
    <div
      className="w-24 h-14 shrink-0 relative group"
      title={`Saturación del pool comercial: ${clamped}% (Meta saludable ≤ 85%)`}
    >
      <svg className="w-full h-full" viewBox="0 0 100 58" fill="none">
        <path
          d="M12,50 A38,38 0 0,1 88,50"
          stroke="#F1F4F9"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <path
          d="M12,50 A38,38 0 0,1 88,50"
          stroke={strokeColor}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-500 ease-out"
        />
        <text
          x="50"
          y="50"
          textAnchor="middle"
          fill="#1E293B"
          fontSize="12"
          fontWeight="700"
          className="font-display tabular-nums"
        >
          {clamped}%
        </text>
      </svg>
    </div>
  );
}

export function KpiGrid({ kpis }: KpiGridProps) {
  const teamBadgeCls =
    kpis.teamSaturationPct > 88
      ? "bg-coral-soft text-coral-text"
      : kpis.teamSaturationPct >= 82
      ? "bg-amber-soft text-amber-text"
      : "bg-emerald-soft text-emerald-text";

  return (
    <section
      aria-label="KPIs Ejecutivos"
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch"
    >
      {/* KPI 1: Leads Totales Captados */}
      <article className="bg-card rounded-3xl p-7 shadow-exec flex flex-col justify-between gap-4 h-full">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-sub uppercase tracking-wide">
            Leads Totales Captados
          </span>
          <span className="px-3 py-1 rounded-full bg-emerald-soft text-emerald-text text-xs font-semibold tabular-nums">
            {kpis.totalLeadsDelta}
          </span>
        </div>
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="font-display text-3xl font-extrabold text-navy-exec tabular-nums tracking-tight">
              {kpis.totalLeads.toLocaleString("en-US")}
            </p>
            <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-canvas text-[11px] font-medium text-slate-sub tabular-nums">
              <span className="w-2 h-2 rounded-full bg-navy-exec" />
              Pauta {kpis.pautaSharePct}%
              <span className="text-slate-muted">·</span>
              <span className="w-2 h-2 rounded-full bg-emerald-win" />
              Orgánico {kpis.organicoSharePct}%
            </div>
          </div>
          <MiniSparkline
            data={kpis.leadsSparkline}
            color="#0F294A"
            gradientId="grad-kpi-navy"
          />
        </div>
      </article>

      {/* KPI 2: Perfilados por NOA IA */}
      {(() => {
        const hasNoaData =
          kpis.noaProfiledPct > 0 ||
          kpis.noaHotPct > 0 ||
          kpis.noaWarmPct > 0 ||
          kpis.noaColdPct > 0;
        return (
          <article className="bg-card rounded-3xl p-7 shadow-exec flex flex-col justify-between gap-4 h-full">
            <div className="flex items-center justify-between gap-2">
              <span
                className={`text-xs font-semibold uppercase tracking-wide flex items-center gap-1.5 ${
                  hasNoaData ? "text-noa-violet" : "text-slate-sub"
                }`}
              >
                <span
                  className="material-symbols-outlined text-[16px]"
                  aria-hidden="true"
                >
                  auto_awesome
                </span>
                Perfilados por NOA IA
              </span>
              {hasNoaData ? (
                <span className="px-3 py-1 rounded-full bg-noa-soft text-noa-violet text-xs font-semibold tabular-nums">
                  {kpis.noaProfiledDelta}
                </span>
              ) : (
                <span className="px-3 py-1 rounded-full bg-canvas text-slate-sub text-xs font-semibold">
                  Sin datos
                </span>
              )}
            </div>

            {hasNoaData ? (
              <div className="flex items-end justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <p className="font-display text-3xl font-extrabold text-indigo-deep tabular-nums tracking-tight">
                    {kpis.noaProfiledPct.toFixed(1)}%
                  </p>
                  <div className="mt-3 flex flex-col gap-1.5">
                    <div className="w-full h-2.5 rounded-full bg-canvas overflow-hidden flex">
                      <div
                        className="bg-coral-alert h-full transition-all duration-300"
                        style={{ width: `${kpis.noaHotPct}%` }}
                        title={`Caliente: ${kpis.noaHotPct}%`}
                      />
                      <div
                        className="bg-amber-cap h-full transition-all duration-300"
                        style={{ width: `${kpis.noaWarmPct}%` }}
                        title={`Tibio: ${kpis.noaWarmPct}%`}
                      />
                      <div
                        className="bg-cold-blue h-full transition-all duration-300"
                        style={{ width: `${kpis.noaColdPct}%` }}
                        title={`Frío: ${kpis.noaColdPct}%`}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-medium tabular-nums gap-1">
                      <span className="text-coral-text">
                        Caliente {kpis.noaHotPct}%
                      </span>
                      <span className="text-amber-text">
                        Tibio {kpis.noaWarmPct}%
                      </span>
                      <span className="text-cold-text">
                        Frío {kpis.noaColdPct}%
                      </span>
                    </div>
                  </div>
                </div>
                <MiniSparkline
                  data={kpis.noaSparkline}
                  color="#7C3AED"
                  gradientId="grad-kpi-noa"
                  unit="%"
                />
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                <p className="font-display text-2xl font-extrabold text-slate-muted tracking-tight">
                  Sin datos
                </p>
                <div className="w-full h-2 rounded-full bg-canvas overflow-hidden" />
                <p className="text-[11px] text-slate-muted leading-snug">
                  Los archivos Excel cargados no incluyen campos del Agente NOA
                  IA. Se activará automáticamente al conectar el webhook de
                  Conecta CRM.
                </p>
              </div>
            )}
          </article>
        );
      })()}

      {/* KPI 3: Cola Crítica Sin Gestionar */}
      <article className="bg-card rounded-3xl p-7 shadow-exec-coral flex flex-col justify-between gap-4 h-full">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-sub uppercase tracking-wide">
            Cola Crítica Sin Gestionar
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-coral-soft text-coral-text text-xs font-semibold tabular-nums">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-coral-alert opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-coral-alert" />
            </span>
            SLA &gt; 15m
          </span>
        </div>
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="font-display text-3xl font-extrabold text-coral-text tabular-nums tracking-tight">
              {kpis.criticalQueueCount.toLocaleString("en-US")}
            </p>
            <p className="text-xs text-coral-text font-medium mt-2 tabular-nums">
              {kpis.criticalOver15mCount.toLocaleString("en-US")} leads superan
              15 min sin 1er contacto
            </p>
          </div>
          <MiniSparkline
            data={kpis.criticalSparkline}
            color="#F43F5E"
            gradientId="grad-kpi-coral"
          />
        </div>
      </article>

      {/* KPI 4: Contactabilidad Efectiva */}
      <article className="bg-card rounded-3xl p-7 shadow-exec flex flex-col justify-between gap-4 h-full">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-sub uppercase tracking-wide">
            Contactabilidad Efectiva
          </span>
          <span className="px-3 py-1 rounded-full bg-emerald-soft text-emerald-text text-xs font-semibold tabular-nums">
            {kpis.contactabilityDelta}
          </span>
        </div>
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="font-display text-3xl font-extrabold text-indigo-deep tabular-nums tracking-tight">
              {kpis.contactabilityPct.toFixed(1)}%
            </p>
            <p className="text-xs text-slate-muted mt-2 tabular-nums">
              {kpis.bidirectionalLeads.toLocaleString("en-US")} leads en
              conversación bidireccional
            </p>
          </div>
          <MiniSparkline
            data={kpis.contactabilitySparkline}
            color="#10B981"
            gradientId="grad-kpi-emerald-1"
            unit="%"
          />
        </div>
      </article>

      {/* KPI 5: Conversión Final (Lamb Admisión) */}
      <article className="bg-card rounded-3xl p-7 shadow-exec flex flex-col justify-between gap-4 h-full">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-sub uppercase tracking-wide">
            Conversión Final (Lamb Admisión)
          </span>
          <span className="px-3 py-1 rounded-full bg-emerald-soft text-emerald-text text-xs font-semibold tabular-nums">
            {kpis.finalConversionDelta}
          </span>
        </div>
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="font-display text-3xl font-extrabold text-emerald-text tabular-nums tracking-tight">
              {kpis.finalConversionPct.toFixed(1)}%
            </p>
            <p className="text-xs text-slate-muted mt-2 tabular-nums">
              {kpis.enrolledCount.toLocaleString("en-US")} Inscritos ·{" "}
              {kpis.admittedCount.toLocaleString("en-US")} Ingresantes
            </p>
          </div>
          <MiniSparkline
            data={kpis.conversionSparkline}
            color="#10B981"
            gradientId="grad-kpi-emerald-2"
            unit="%"
          />
        </div>
      </article>

      {/* KPI 6: Capacidad del Equipo (Radial Gauge) */}
      <article className="bg-card rounded-3xl p-7 shadow-exec flex flex-col justify-between gap-4 h-full">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-sub uppercase tracking-wide">
            Capacidad del Equipo (Saturación)
          </span>
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold tabular-nums ${teamBadgeCls}`}
          >
            {kpis.teamStatusLabel}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="font-display text-3xl font-extrabold text-indigo-deep tabular-nums tracking-tight">
              {kpis.teamSaturationPct}%
            </p>
            <p className="text-xs text-slate-muted mt-2 tabular-nums">
              {kpis.saturatedAdvisorsCount === 0
                ? "Pool balanceado · 0 asesores saturados"
                : `Carga saludable · ${kpis.saturatedAdvisorsCount} ${
                    kpis.saturatedAdvisorsCount === 1
                      ? "asesor saturado"
                      : "asesores saturados"
                  }`}
            </p>
          </div>
          <CapacityRadialGauge pct={kpis.teamSaturationPct} />
        </div>
      </article>
    </section>
  );
}
