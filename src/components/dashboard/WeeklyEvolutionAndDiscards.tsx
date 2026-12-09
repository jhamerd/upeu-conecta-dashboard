"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  DiscardReasonItem,
  WeeklyEvolutionPoint,
} from "@/types/dashboard";

interface WeeklyEvolutionAndDiscardsProps {
  title: string;
  subtitle: string;
  weeklyEvolution: WeeklyEvolutionPoint[];
  discardReasons: {
    totalDiscards: number;
    items: DiscardReasonItem[];
  };
}

const DISCARD_TONE_STYLES: Record<
  DiscardReasonItem["tone"],
  { text: string; bar: string }
> = {
  coral: { text: "text-coral-text", bar: "bg-coral-alert" },
  "coral-soft": { text: "text-coral-text", bar: "bg-coral-alert/80" },
  amber: { text: "text-amber-text", bar: "bg-amber-cap" },
  indigo: { text: "text-slate-sub", bar: "bg-indigo-deep/70" },
  slate: { text: "text-slate-sub", bar: "bg-slate-muted/60" },
};

export function WeeklyEvolutionAndDiscards({
  title,
  subtitle,
  weeklyEvolution,
  discardReasons,
}: WeeklyEvolutionAndDiscardsProps) {
  return (
    <section
      aria-label="Evolución Semanal y Motivos de Descarte"
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
    >
      {/* Evolución Temporal (Curvas Suaves, 7 cols) */}
      <article className="lg:col-span-7 bg-card rounded-3xl p-7 shadow-exec flex flex-col justify-between gap-4 h-full">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-indigo-deep">
              {title}
            </h2>
            <p className="text-xs text-slate-muted mt-0.5">{subtitle}</p>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 text-navy-exec">
              <span className="w-2.5 h-2.5 rounded-full bg-navy-exec" />
              Leads Captados
            </span>
            <span className="inline-flex items-center gap-1.5 text-emerald-text">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-win" />
              Inscritos (×10 esc.)
            </span>
          </div>
        </div>

        <div className="w-full h-60 pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={weeklyEvolution}
              margin={{ top: 18, right: 16, left: -12, bottom: 4 }}
            >
              <defs>
                <linearGradient id="area-leads-wk" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0F294A" stopOpacity={0.18} />
                  <stop offset="100%" stopColor="#0F294A" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="area-insc-wk" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10B981" stopOpacity={0.22} />
                  <stop offset="100%" stopColor="#10B981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                vertical={false}
                stroke="#F1F4F9"
                strokeDasharray="0"
              />
              <XAxis
                dataKey="week"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#526075", fontSize: 11, fontWeight: 500 }}
                dy={8}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#94A3B8", fontSize: 10 }}
                tickFormatter={(v: number) =>
                  v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v)
                }
              />
              <Tooltip
                cursor={{ stroke: "#CBD5E1", strokeWidth: 1, strokeDasharray: "4 4" }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const pt = payload[0].payload as WeeklyEvolutionPoint;
                  const conv =
                    pt.leads > 0
                      ? ((pt.enrolled / pt.leads) * 100).toFixed(1)
                      : "0.0";
                  return (
                    <div className="rounded-2xl bg-card border border-surface-soft px-4 py-3 shadow-lg text-xs">
                      <p className="font-display font-bold text-indigo-deep mb-1.5">
                        {pt.week}
                      </p>
                      <div className="flex flex-col gap-1 tabular-nums">
                        <div className="flex items-center justify-between gap-4">
                          <span className="inline-flex items-center gap-1.5 text-slate-sub">
                            <span className="w-2 h-2 rounded-full bg-navy-exec" />
                            Leads Captados
                          </span>
                          <strong className="text-navy-exec">
                            {pt.leads.toLocaleString("en-US")}
                          </strong>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <span className="inline-flex items-center gap-1.5 text-slate-sub">
                            <span className="w-2 h-2 rounded-full bg-emerald-win" />
                            Inscritos reales
                          </span>
                          <strong className="text-emerald-text">
                            {pt.enrolled.toLocaleString("en-US")}
                          </strong>
                        </div>
                        <div className="flex items-center justify-between gap-4 pt-1 mt-1 border-t border-surface-soft">
                          <span className="text-slate-muted">Conv. semanal</span>
                          <span className="font-bold text-emerald-text">
                            {conv}%
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey="leads"
                stroke="#0F294A"
                strokeWidth={3}
                fill="url(#area-leads-wk)"
                dot={{ r: 3.5, fill: "#0F294A", strokeWidth: 0 }}
                activeDot={{ r: 5.5, fill: "#0F294A", stroke: "#FFFFFF", strokeWidth: 2 }}
              />
              <Area
                type="monotone"
                dataKey="enrolledScaled"
                stroke="#10B981"
                strokeWidth={3}
                fill="url(#area-insc-wk)"
                dot={{ r: 3.5, fill: "#10B981", strokeWidth: 0 }}
                activeDot={{ r: 5.5, fill: "#10B981", stroke: "#FFFFFF", strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </article>

      {/* Top 5 Motivos de Descarte (5 cols) */}
      <article className="lg:col-span-5 bg-card rounded-3xl p-7 shadow-exec flex flex-col justify-between gap-4 h-full">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-indigo-deep">
              ¿Por qué perdemos leads?
            </h2>
            <span className="px-3 py-1 rounded-full bg-coral-soft text-coral-text text-xs font-semibold tabular-nums">
              {discardReasons.totalDiscards.toLocaleString("en-US")} descartes
            </span>
          </div>
          <p className="text-xs text-slate-muted mt-0.5">
            Top 5 Motivos de Descarte registrados en Conecta CRM
          </p>
        </div>

        <div className="flex flex-col gap-3.5">
          {discardReasons.items.map((item) => {
            const style = DISCARD_TONE_STYLES[item.tone];
            return (
              <div
                key={item.id}
                className="flex flex-col gap-1.5 group rounded-xl p-1 -m-1 hover:bg-canvas/70 transition-colors"
              >
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-semibold text-indigo-deep">
                    {item.label}
                  </span>
                  <span className={`font-bold tabular-nums ${style.text}`}>
                    {item.pct}% ({item.count.toLocaleString("en-US")})
                  </span>
                </div>
                <div className="w-full h-3 rounded-full bg-canvas overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${style.bar}`}
                    style={{ width: `${item.barWidthPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </article>
    </section>
  );
}
