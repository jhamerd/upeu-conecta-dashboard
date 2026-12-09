"use client";

import type { CampusFilter, GoalProgressSummary } from "@/types/dashboard";

interface GoalProgressSectionProps {
  goalProgress: GoalProgressSummary;
  selectedCampus: CampusFilter;
  onSelectCampus: (campus: CampusFilter) => void;
}

const TONE_MAP = {
  emerald: {
    pill: "bg-emerald-soft text-emerald-text",
    bar: "bg-emerald-win",
  },
  navy: {
    pill: "bg-emerald-soft text-emerald-text",
    bar: "bg-navy-exec",
  },
  amber: {
    pill: "bg-amber-soft text-amber-text",
    bar: "bg-amber-cap",
  },
};

export function GoalProgressSection({
  goalProgress,
  selectedCampus,
  onSelectCampus,
}: GoalProgressSectionProps) {
  return (
    <section
      aria-label="Avance hacia la Meta de Inscritos"
      className="bg-card rounded-3xl p-7 shadow-exec flex flex-col gap-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-emerald-soft text-emerald-text flex items-center justify-center">
            <span
              className="material-symbols-outlined text-[20px]"
              aria-hidden="true"
            >
              flag
            </span>
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-indigo-deep">
              Avance hacia la Meta de Inscritos
            </h2>
            <p className="text-xs text-slate-muted">
              Seguimiento ejecutivo por sede UPeU frente a meta de convocatoria
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-navy-exec text-white text-xs font-semibold tabular-nums">
          <span
            className="material-symbols-outlined text-[15px]"
            aria-hidden="true"
          >
            schedule
          </span>
          Faltan {goalProgress.daysRemaining} días para el cierre · Meta Global:{" "}
          {goalProgress.globalPct}% alcanzado (
          {goalProgress.globalCurrent.toLocaleString("en-US")} /{" "}
          {goalProgress.globalTarget.toLocaleString("en-US")} inscritos)
        </span>
      </div>

      <div
        className={`grid grid-cols-1 gap-6 ${
          goalProgress.campuses.length === 1
            ? "md:grid-cols-1"
            : goalProgress.campuses.length === 2
            ? "md:grid-cols-2"
            : "md:grid-cols-3"
        }`}
      >
        {goalProgress.campuses.map((campus) => {
          const tone = TONE_MAP[campus.tone];
          const isSelected = selectedCampus === campus.id;
          return (
            <button
              key={campus.id}
              type="button"
              onClick={() =>
                onSelectCampus(isSelected ? "all" : campus.id)
              }
              className={`rounded-2xl bg-canvas p-5 flex flex-col gap-3 text-left transition cursor-pointer ${
                isSelected
                  ? "ring-2 ring-navy-exec/80"
                  : "hover:ring-2 hover:ring-navy-exec/20"
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <span className="text-sm font-bold text-indigo-deep">
                  {campus.name}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold tabular-nums ${tone.pill}`}
                >
                  {campus.pct}%
                </span>
              </div>
              <div className="w-full h-4 rounded-full bg-card overflow-hidden p-0.5">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${tone.bar}`}
                  style={{ width: `${Math.min(100, campus.pct)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-slate-sub tabular-nums w-full">
                <span>
                  <strong>{campus.current.toLocaleString("en-US")}</strong>{" "}
                  inscritos actuales
                </span>
                <span>
                  Meta: <strong>{campus.target.toLocaleString("en-US")}</strong>
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
