"use client";

import type { RoiAndAttributionData } from "@/types/dashboard";

interface RoiAndAttributionSectionProps {
  roiAndAttribution: RoiAndAttributionData;
}

const ROAS_PILL_CLS = {
  emerald: "bg-emerald-soft text-emerald-text",
  noa: "bg-noa-soft text-noa-violet",
  amber: "bg-amber-soft text-amber-text",
};

export function RoiAndAttributionSection({
  roiAndAttribution,
}: RoiAndAttributionSectionProps) {
  return (
    <section
      aria-label="ROI de Campañas y Atribución Multicanal"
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
              ROI de Campañas y Atribución Multicanal
            </h2>
            <p className="text-xs text-slate-muted mt-0.5">
              Retorno sobre inversión publicitaria (ROAS), costo por inscrito
              (CAC) y ruta de conversión
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-soft text-emerald-text text-xs font-bold tabular-nums">
          ROAS Global: {roiAndAttribution.globalRoas.toFixed(1)}x · Retorno
          Estimado: S/{" "}
          {roiAndAttribution.estimatedReturnSoles.toLocaleString("en-US")}
        </span>
      </div>

      {/* 4 Executive ROI Pills */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-canvas p-4 flex flex-col gap-1">
          <span className="text-[11px] font-semibold text-slate-muted uppercase">
            Inversión Pauta Vigente
          </span>
          <p className="font-display text-2xl font-extrabold text-navy-exec tabular-nums">
            S/ {roiAndAttribution.totalInvestmentSoles.toLocaleString("en-US")}
          </p>
          <span className="text-[11px] text-slate-sub tabular-nums">
            {roiAndAttribution.investmentMixLabel}
          </span>
        </div>
        <div className="rounded-2xl bg-canvas p-4 flex flex-col gap-1">
          <span className="text-[11px] font-semibold text-slate-muted uppercase">
            CAC Promedio (Inscrito)
          </span>
          <p className="font-display text-2xl font-extrabold text-emerald-text tabular-nums">
            S/ {roiAndAttribution.avgCacSoles.toFixed(2)}
          </p>
          <span className="text-[11px] text-emerald-text font-semibold tabular-nums">
            {roiAndAttribution.cacDeltaLabel}
          </span>
        </div>
        <div className="rounded-2xl bg-canvas p-4 flex flex-col gap-1">
          <span className="text-[11px] font-semibold text-slate-muted uppercase">
            ROAS Neto Estimado
          </span>
          <p className="font-display text-2xl font-extrabold text-indigo-deep tabular-nums">
            {roiAndAttribution.globalRoas.toFixed(1)}x
          </p>
          <span className="text-[11px] text-slate-sub tabular-nums">
            {roiAndAttribution.topRoasNote}
          </span>
        </div>
        <div className="rounded-2xl bg-canvas p-4 flex flex-col gap-1">
          <span className="text-[11px] font-semibold text-slate-muted uppercase">
            Asistencia Orgánica / IA
          </span>
          <p className="font-display text-2xl font-extrabold text-noa-violet tabular-nums">
            {roiAndAttribution.aiAssistedPct.toFixed(1)}%
          </p>
          <span className="text-[11px] text-slate-sub tabular-nums">
            Inscritos asistidos por NOA IA + WA
          </span>
        </div>
      </div>

      {/* 2-Column Deep Dive: Campaigns ROI + Multi-Touch Attribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left (7 cols): Rendimiento y ROI por Campaña */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          <h3 className="text-xs font-bold text-slate-sub uppercase tracking-wide">
            Rendimiento por Campaña Activa
          </h3>

          {roiAndAttribution.campaigns.map((camp) => (
            <div
              key={camp.id}
              className="rounded-2xl bg-canvas p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-surface-soft/80 transition-colors"
            >
              <div>
                <p className="text-xs font-bold text-indigo-deep">{camp.name}</p>
                <p className="text-[11px] text-slate-muted tabular-nums mt-0.5">
                  Inversión: S/ {camp.investmentSoles.toLocaleString("en-US")} ·
                  CPL: S/ {camp.cplSoles.toFixed(2)} · CAC: S/ {camp.cacSoles}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-indigo-deep tabular-nums">
                  {camp.enrolled.toLocaleString("en-US")} insc.
                </span>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold tabular-nums ${ROAS_PILL_CLS[camp.tone]}`}
                >
                  ROAS {camp.roas.toFixed(1)}x
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Right (5 cols): Atribución Primer Contacto vs. Cierre */}
        <div className="lg:col-span-5 rounded-2xl bg-canvas p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-slate-sub uppercase tracking-wide">
              Atribución: 1er Contacto vs. Cierre
            </h3>
            <div className="flex items-center gap-2.5 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1 text-navy-exec">
                <span className="w-2 h-2 rounded-full bg-navy-exec" />
                1er Contacto
              </span>
              <span className="inline-flex items-center gap-1 text-emerald-text">
                <span className="w-2 h-2 rounded-full bg-emerald-win" />
                Cierre
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-3.5">
            {roiAndAttribution.touchpointComparison.map((tp) => (
              <div key={tp.id} className="flex flex-col gap-1">
                <div className="flex justify-between text-xs font-semibold text-indigo-deep tabular-nums">
                  <span>{tp.channel}</span>
                  <span>
                    {tp.firstTouchPct}% → {tp.closingPct}%
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <div className="w-full h-2 rounded-full bg-card overflow-hidden">
                    <div
                      className="h-full bg-navy-exec rounded-full transition-all duration-500"
                      style={{ width: `${tp.firstTouchPct}%` }}
                    />
                  </div>
                  <div className="w-full h-2 rounded-full bg-card overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        tp.closingColor === "noa"
                          ? "bg-noa-violet"
                          : "bg-emerald-win"
                      }`}
                      style={{ width: `${tp.closingPct}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-slate-muted pt-2 border-t border-surface-soft">
            Nota: NOA IA y WhatsApp Directo duplican su participación en la
            etapa de cierre frente a la captación inicial.
          </p>
        </div>
      </div>
    </section>
  );
}
