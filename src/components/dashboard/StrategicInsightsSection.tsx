"use client";

import type { StrategicInsight } from "@/types/dashboard";

interface StrategicInsightsSectionProps {
  insights: StrategicInsight[];
}

const INSIGHT_TONE = {
  amber: {
    iconWrap: "bg-amber-soft text-amber-text",
    title: "text-amber-text",
  },
  emerald: {
    iconWrap: "bg-emerald-soft text-emerald-text",
    title: "text-emerald-text",
  },
  coral: {
    iconWrap: "bg-coral-soft text-coral-text",
    title: "text-coral-text",
  },
};

export function StrategicInsightsSection({
  insights,
}: StrategicInsightsSectionProps) {
  return (
    <section
      aria-label="Insights Estratégicos Automatizados"
      className="rounded-3xl p-7 shadow-exec"
      style={{
        background: "linear-gradient(135deg, #EEF2FF 0%, #F8FAFC 100%)",
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <span
            className="material-symbols-outlined text-[20px] text-noa-violet"
            aria-hidden="true"
          >
            insights
          </span>
          <h2 className="font-display text-base font-bold text-indigo-deep">
            Insights Estratégicos Automatizados
          </h2>
        </div>
        <span className="px-3.5 py-1 rounded-full bg-card text-xs font-medium text-slate-sub shadow-sm">
          Motor de Inteligencia · Conecta CRM + NOA IA
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
        {insights.map((ins) => {
          const tone = INSIGHT_TONE[ins.tone];
          return (
            <div
              key={ins.id}
              className="bg-card/95 rounded-2xl p-5 flex items-start gap-3.5 h-full shadow-sm"
            >
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${tone.iconWrap}`}
              >
                <span
                  className="material-symbols-outlined text-[18px]"
                  aria-hidden="true"
                >
                  {ins.icon}
                </span>
              </div>
              <div>
                <p
                  className={`text-xs font-bold uppercase tracking-wide mb-1 ${tone.title}`}
                >
                  {ins.category}
                </p>
                <p className="text-xs text-indigo-deep leading-relaxed">
                  {ins.textParts.map((part, idx) =>
                    part.bold ? (
                      <strong key={idx}>{part.text}</strong>
                    ) : (
                      <span key={idx}>{part.text}</span>
                    )
                  )}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
