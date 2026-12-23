"use client";

import { useState } from "react";
import { useDashboardData } from "@/hooks/useDashboardData";
import { buildExecutiveCsv } from "@/services/dashboard";
import type { DashboardSnapshot, PautaDetailsData } from "@/types/dashboard";
import { CapacityControlSection } from "./CapacityControlSection";
import { DailyLeadsSection } from "./DailyLeadsSection";
import { DashboardHeader } from "./DashboardHeader";
import { FunnelAndAttribution } from "./FunnelAndAttribution";
import { GoalProgressSection } from "./GoalProgressSection";
import { KpiGrid } from "./KpiGrid";
import { PautaDetailsSection } from "./PautaDetailsSection";
import { ReadingGuideDrawer } from "./ReadingGuideDrawer";
import { RoiAndAttributionSection } from "./RoiAndAttributionSection";
import { ShiftsAdvisorsAcademic } from "./ShiftsAdvisorsAcademic";
import { StrategicInsightsSection } from "./StrategicInsightsSection";
import { WeeklyEvolutionAndDiscards } from "./WeeklyEvolutionAndDiscards";

interface DashboardClientProps {
  initialSnapshot: DashboardSnapshot;
  initialPautaDetails: PautaDetailsData;
  initialError?: string | null;
}

export function DashboardClient({
  initialSnapshot,
  initialPautaDetails,
  initialError = null,
}: DashboardClientProps) {
  const {
    filters,
    snapshot,
    pautaDetails,
    error,
    rebalanced,
    shiftScenario,
    isPending,
    realtimePulse,
    updateFilters,
    resetFilters,
    toggleRebalance,
    setShiftScenario,
    retry,
  } = useDashboardData(initialSnapshot, initialPautaDetails, initialError);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [guideOpen, setGuideOpen] = useState<boolean>(false);

  const handleJumpToSection = (sectionId: string) => {
    setTimeout(() => {
      if (sectionId === "sec-header") {
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 80);
  };

  const handleExportExecutive = () => {
    const csv = buildExecutiveCsv(snapshot);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const stamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.setAttribute(
      "download",
      `UPeU-Conecta-CRM-Ejecutivo-${filters.funnel}-${stamp}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setToastMessage("Reporte ejecutivo CSV exportado con los filtros activos.");
    setTimeout(() => setToastMessage(null), 3200);
  };

  const handleToggleCampaign = (utmCampaign: string) => {
    const exists = filters.campaigns.includes(utmCampaign);
    const nextCampaigns = exists
      ? filters.campaigns.filter((c) => c !== utmCampaign)
      : [...filters.campaigns, utmCampaign];
    updateFilters({ campaigns: nextCampaigns });
  };

  return (
    <div className="min-h-screen bg-canvas text-indigo-deep">
      <DashboardHeader
        filters={filters}
        funnelBadge={snapshot.funnel.badge}
        dataSource={snapshot.source}
        realtimePulse={realtimePulse}
        onUpdateFilters={updateFilters}
        onResetFilters={resetFilters}
        onExport={handleExportExecutive}
        onOpenGuide={() => setGuideOpen(true)}
      />

      <main
        className={`max-w-[1440px] mx-auto px-4 sm:px-6 py-7 flex flex-col gap-6 transition-opacity duration-200 ${
          isPending ? "opacity-85" : "opacity-100"
        }`}
      >
        {/* Explicit Supabase Error Alert (zero silent mock fallback) */}
        {error && (
          <div
            role="alert"
            className="rounded-3xl bg-coral-soft border border-coral-alert/30 px-6 py-4 flex flex-wrap items-center justify-between gap-4 shadow-exec-coral"
          >
            <div className="flex items-start gap-3 min-w-0">
              <span
                className="material-symbols-outlined text-[20px] text-coral-alert shrink-0 mt-0.5"
                aria-hidden="true"
              >
                error
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-coral-text uppercase tracking-wide">
                  Error de consulta en Supabase (sin fallback demo)
                </p>
                <p className="text-xs text-coral-text/90 mt-0.5 break-words font-mono">
                  {error}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={retry}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-coral-alert text-white text-xs font-semibold hover:opacity-95 transition cursor-pointer shrink-0"
            >
              <span
                className="material-symbols-outlined text-[15px]"
                aria-hidden="true"
              >
                refresh
              </span>
              Reintentar
            </button>
          </div>
        )}

        {/* Bloque 1: 6 KPIs Ejecutivos con Micro-Gráficos */}
        <div id="sec-kpis" className="scroll-mt-44">
          <KpiGrid kpis={snapshot.kpis} />
        </div>

        {/* Bloque Diario: Ingresos por Día (Pregrado vs. EAD y Tipo de Campaña) */}
        <div id="sec-daily-leads" className="scroll-mt-44">
          <DailyLeadsSection
            dailyBreakdown={pautaDetails.dailyBreakdown}
            selectedFunnel={filters.funnel}
            selectedCampaigns={filters.campaigns}
            onSelectFunnel={(funnel) => updateFilters({ funnel })}
            onToggleCampaign={handleToggleCampaign}
          />
        </div>

        {/* Bloque Operativo Detallado: Campañas UTM, Escuelas, Search y Explorador de Leads Reales */}
        <div id="sec-pauta-details" className="scroll-mt-44">
          <PautaDetailsSection
            details={pautaDetails}
            selectedCampaigns={filters.campaigns}
            selectedCareer={filters.career}
            onToggleCampaign={handleToggleCampaign}
            onSelectCareer={(career) => updateFilters({ career })}
          />
        </div>

        {/* Bloque Gerencial 1: Avance hacia la Meta de Inscritos */}
        <div id="sec-goals" className="scroll-mt-44">
          <GoalProgressSection
            goalProgress={snapshot.goalProgress}
            selectedCampus={filters.campus}
            onSelectCampus={(campus) => updateFilters({ campus })}
          />
        </div>

        {/* Bloque 2: Insights Estratégicos Automatizados */}
        <div id="sec-insights" className="scroll-mt-44">
          <StrategicInsightsSection insights={snapshot.insights} />
        </div>

        {/* Bloque Gerencial 2 & 3: Evolución Temporal + Top 5 Motivos de Descarte */}
        <div id="sec-evolution" className="scroll-mt-44">
          <WeeklyEvolutionAndDiscards
            title={snapshot.evolutionTitle}
            subtitle={snapshot.evolutionSubtitle}
            weeklyEvolution={snapshot.weeklyEvolution}
            discardReasons={snapshot.discardReasons}
          />
        </div>

        {/* Bloque 3: Embudo Dinámico + Atribución de Canales */}
        <div id="sec-funnel" className="scroll-mt-44">
          <FunnelAndAttribution
            funnel={snapshot.funnel}
            channelAttribution={snapshot.channelAttribution}
            selectedFunnel={filters.funnel}
            onSelectFunnel={(funnel) => updateFilters({ funnel })}
          />
        </div>

        {/* Bloque 4: Tiempos por Turno + Ranking Asesores + Explorador Académico */}
        <div id="sec-shifts" className="scroll-mt-44">
          <ShiftsAdvisorsAcademic
            shiftResponse={snapshot.shiftResponse}
            advisorRanking={snapshot.advisorRanking}
            selectedAdvisor={filters.advisor}
            onSelectAdvisor={(advisor) => updateFilters({ advisor })}
            academicExplorer={snapshot.academicExplorer}
          />
        </div>

        {/* Bloque 5: Inversión Meta Ads Manager y Eficiencia de Pauta */}
        <div id="sec-roi" className="scroll-mt-44">
          <RoiAndAttributionSection
            roiAndAttribution={snapshot.roiAndAttribution}
            filters={filters}
            pautaDetails={pautaDetails}
            onToggleCampaign={handleToggleCampaign}
          />
        </div>

        {/* Bloque 6: Centro de Control de Desempeño y Planificación de Capacidad */}
        <div id="sec-capacity" className="scroll-mt-44">
          <CapacityControlSection
            capacity={snapshot.capacityControl}
            rebalanced={rebalanced}
            shiftScenario={shiftScenario}
            onToggleRebalance={toggleRebalance}
            onChangeShiftScenario={setShiftScenario}
          />
        </div>
      </main>

      {/* Interactive Reading Guide Drawer */}
      <ReadingGuideDrawer
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        onJumpToSection={handleJumpToSection}
      />

      {/* Export confirmation toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-navy-exec text-white text-xs font-semibold shadow-xl"
        >
          <span
            className="material-symbols-outlined text-[18px] text-emerald-win"
            aria-hidden="true"
          >
            check_circle
          </span>
          {toastMessage}
        </div>
      )}
    </div>
  );
}
