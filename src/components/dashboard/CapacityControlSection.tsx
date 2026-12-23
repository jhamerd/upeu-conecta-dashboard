"use client";

import type { CapacityControlData, ShiftScenarioKey } from "@/types/dashboard";

interface CapacityControlSectionProps {
  capacity: CapacityControlData;
  rebalanced: boolean;
  shiftScenario: ShiftScenarioKey;
  onToggleRebalance: () => void;
  onChangeShiftScenario: (scenario: ShiftScenarioKey) => void;
}

const SHIFT_TONE_PILL = {
  emerald: "bg-emerald-soft text-emerald-text",
  amber: "bg-amber-soft text-amber-text",
  coral: "bg-coral-soft text-coral-text",
};

const SHIFT_TONE_BAR = {
  emerald: "bg-emerald-win",
  amber: "bg-amber-cap",
  coral: "bg-coral-alert",
};

export function CapacityControlSection({
  capacity,
  rebalanced,
  shiftScenario,
  onToggleRebalance,
  onChangeShiftScenario,
}: CapacityControlSectionProps) {
  return (
    <section
      aria-label="Centro de Control de Desempeño y Planificación de Capacidad"
      className="bg-card rounded-3xl p-7 shadow-exec flex flex-col gap-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-navy-exec text-white flex items-center justify-center shrink-0">
            <span
              className="material-symbols-outlined text-[20px]"
              aria-hidden="true"
            >
              tune
            </span>
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-indigo-deep">
              Centro de Control: Desempeño y Planificación de Capacidad
            </h2>
            <p className="text-xs text-slate-muted mt-0.5">
              Balanceo de carga en tiempo real, cumplimiento de cadencia SLA y
              simulador de dotación por turno
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {rebalanced || capacity.saturatedCount === 0 ? (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-soft text-emerald-text text-xs font-bold tabular-nums">
              <span
                className="w-2 h-2 rounded-full bg-emerald-win"
                aria-hidden="true"
              />
              0 asesores saturados · Pool balanceado
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-coral-soft text-coral-text text-xs font-bold tabular-nums">
              <span
                className="w-2 h-2 rounded-full bg-coral-alert"
                aria-hidden="true"
              />
              {capacity.saturatedCount} asesores saturados ·{" "}
              {capacity.atRiskLeadsCount} leads en riesgo
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-soft text-emerald-text text-xs font-bold tabular-nums">
            Capacidad Pool: {capacity.poolCapacityPct}% (Meta ≤ 85%)
          </span>
        </div>
      </div>

      {/* 4 Executive Capacity KPI Pills */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-canvas p-4 flex flex-col gap-1">
          <span className="text-[11px] font-semibold text-slate-muted uppercase">
            Carga Promedio / Asesor
          </span>
          <p className="font-display text-2xl font-extrabold text-navy-exec tabular-nums">
            {capacity.avgLoadPerAdvisor.toFixed(1)}{" "}
            <span className="text-sm font-semibold text-slate-sub">leads</span>
          </p>
          <span className="text-[11px] text-slate-sub tabular-nums">
            {capacity.healthyRangeLabel}
          </span>
        </div>

        <div className="rounded-2xl bg-canvas p-4 flex flex-col gap-1">
          <span className="text-[11px] font-semibold text-slate-muted uppercase">
            Cumplimiento SLA &lt; 15m
          </span>
          <p
            className={`font-display text-2xl font-extrabold tabular-nums ${
              capacity.slaCompliancePct >= 85
                ? "text-emerald-text"
                : "text-amber-text"
            }`}
          >
            {capacity.slaCompliancePct.toFixed(1)}%
          </p>
          <span className="text-[11px] text-slate-sub tabular-nums">
            {capacity.slaMetaLabel}
          </span>
        </div>

        <div className="rounded-2xl bg-canvas p-4 flex flex-col gap-1">
          <span className="text-[11px] font-semibold text-slate-muted uppercase">
            Cadencia 24h / 36h / 72h
          </span>
          <p className="font-display text-2xl font-extrabold text-emerald-text tabular-nums">
            {capacity.cadenceCompliancePct.toFixed(1)}%
          </p>
          <span className="text-[11px] text-emerald-text font-semibold tabular-nums">
            {capacity.cadenceDeltaLabel}
          </span>
        </div>

        <div className="rounded-2xl bg-canvas p-4 flex flex-col gap-1">
          <span className="text-[11px] font-semibold text-slate-muted uppercase">
            Brecha Turno Noche (18–22h)
          </span>
          <p
            className={`font-display text-2xl font-extrabold tabular-nums ${
              capacity.nightShiftGapTone === "emerald"
                ? "text-emerald-text"
                : "text-coral-text"
            }`}
          >
            {capacity.nightShiftGapLabel}
          </p>
          <span className="text-[11px] text-slate-sub tabular-nums">
            {capacity.nightShiftGapSub}
          </span>
        </div>
      </div>

      {/* 2-Column Control Center: Workload Matrix (7 cols) + Shift Capacity Planner (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left (7 cols): Matriz de Carga y Balanceo por Asesor */}
        <div className="lg:col-span-7 rounded-2xl bg-canvas p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-slate-sub uppercase tracking-wide">
                Matriz de Saturación y Balanceo de Leads
              </h3>
              <p className="text-[11px] text-slate-muted mt-0.5">
                Capacidad máxima recomendada: 45 leads activos por asesor
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleRebalance}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-navy-exec text-white text-xs font-semibold hover:opacity-95 active:scale-[0.99] transition cursor-pointer"
            >
              <span
                className="material-symbols-outlined text-[15px]"
                aria-hidden="true"
              >
                {rebalanced ? "restart_alt" : "balance"}
              </span>
              {rebalanced
                ? "Restaurar Carga Actual"
                : "Simular Rebalanceo Automático"}
            </button>
          </div>

          <div className="flex flex-col gap-3 max-h-[400px] overflow-y-auto pr-1">
            {capacity.advisors.map((a) => {
              const pct = Math.min(100, Math.round((a.activeLeads / a.maxLeads) * 100));
              const over = a.activeLeads > a.maxLeads;
              const barColor = over
                ? "bg-coral-alert"
                : pct >= 90
                ? "bg-amber-cap"
                : "bg-emerald-win";
              const statusLabel = over
                ? `Saturado (+${a.activeLeads - a.maxLeads})`
                : a.activeLeads < 32
                ? `Disponible (-${a.maxLeads - a.activeLeads})`
                : "Carga Óptima";
              const statusCls = over
                ? "bg-coral-soft text-coral-text"
                : a.activeLeads < 32
                ? "bg-cold-soft text-cold-text"
                : "bg-emerald-soft text-emerald-text";

              return (
                <div
                  key={a.id}
                  className="rounded-2xl bg-card p-3.5 flex flex-col gap-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${a.avatarCls}`}
                      >
                        {a.initials}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-indigo-deep">
                          {a.name}
                        </p>
                        <p className="text-[11px] text-slate-muted">{a.unit}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="text-[11px] text-slate-sub tabular-nums">
                        1ra resp: <strong>{a.firstRespMin}m</strong> · Cadencia:{" "}
                        <strong>{a.cadencePct}%</strong> · Conv:{" "}
                        <strong className="text-emerald-text">
                          {a.conversionPct.toFixed(1)}%
                        </strong>
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${statusCls}`}
                      >
                        {statusLabel}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-2 rounded-full bg-canvas overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-bold text-indigo-deep tabular-nums shrink-0">
                      {a.activeLeads} / {a.maxLeads} leads
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right (5 cols): Planificador de Turnos y Demanda */}
        <div className="lg:col-span-5 rounded-2xl bg-canvas p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-slate-sub uppercase tracking-wide">
                Planificador de Dotación por Turno
              </h3>
              <span className="px-2.5 py-0.5 rounded-full bg-card text-[11px] font-semibold text-indigo-deep tabular-nums">
                {capacity.activeAdvisorsToday} activos hoy
              </span>
            </div>

            {/* Scenario Switcher Pills */}
            <div className="inline-flex items-center gap-1 bg-card p-1 rounded-full self-start">
              <button
                type="button"
                onClick={() => onChangeShiftScenario("actual")}
                className={
                  shiftScenario === "actual"
                    ? "px-3 py-1 rounded-full bg-navy-exec text-white text-[11px] font-semibold cursor-pointer transition"
                    : "px-3 py-1 rounded-full text-slate-sub text-[11px] font-medium hover:text-indigo-deep cursor-pointer transition"
                }
              >
                Escenario Actual
              </button>
              <button
                type="button"
                onClick={() => onChangeShiftScenario("optimizado")}
                className={
                  shiftScenario === "optimizado"
                    ? "px-3 py-1 rounded-full bg-navy-exec text-white text-[11px] font-semibold cursor-pointer transition"
                    : "px-3 py-1 rounded-full text-slate-sub text-[11px] font-medium hover:text-indigo-deep cursor-pointer transition"
                }
              >
                Plan +2 Turno Noche
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            {capacity.shifts.map((s) => (
              <div
                key={s.id}
                className="rounded-2xl bg-card p-3.5 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-indigo-deep">
                    {s.name}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${SHIFT_TONE_PILL[s.pillTone]}`}
                  >
                    {s.status}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-canvas overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${SHIFT_TONE_BAR[s.barTone]}`}
                    style={{ width: `${s.utilizationPct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-sub tabular-nums">
                  <span>
                    Dotación:{" "}
                    <strong>
                      {s.advisorsAssigned} / {s.advisorsRequired} asesores
                    </strong>
                  </span>
                  <span>
                    1ra Resp: <strong>{s.avgRespMin} min prom.</strong>
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-card p-4 flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-noa-soft text-noa-violet flex items-center justify-center shrink-0">
              <span
                className="material-symbols-outlined text-[16px]"
                aria-hidden="true"
              >
                auto_awesome
              </span>
            </div>
            <div>
              <p className="text-xs font-bold text-indigo-deep">
                Recomendación NOA IA · Próximos 7 días
              </p>
              <p className="text-[11px] text-slate-sub leading-relaxed mt-0.5">
                Se proyectan{" "}
                <strong>{capacity.aiRecommendation.projectedLift}</strong>{" "}
                {capacity.aiRecommendation.detailBefore}{" "}
                <strong>{capacity.aiRecommendation.projectedSla}</strong>.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
