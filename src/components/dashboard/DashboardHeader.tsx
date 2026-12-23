"use client";

import {
  CAMPUS_OPTIONS,
  FUNNEL_OPTIONS,
  countActiveFilters,
  getAvailableAdvisors,
  getAvailableCampaigns,
  getAvailableCareers,
  getAvailableFaculties,
  getAvailableOrigins,
  isOrganicoOrigin,
} from "@/services/dashboard/catalog";
import type { DashboardFilters } from "@/types/dashboard";
import { CampaignFilterDropdown } from "./CampaignFilterDropdown";
import { DateRangePickerPopover } from "./DateRangePickerPopover";
import { FilterDropdown } from "./FilterDropdown";

interface DashboardHeaderProps {
  filters: DashboardFilters;
  funnelBadge: string;
  dataSource: "supabase" | "mock";
  realtimePulse: boolean;
  onUpdateFilters: (patch: Partial<DashboardFilters>) => void;
  onResetFilters: () => void;
  onExport: () => void;
  onOpenGuide: () => void;
}

export function DashboardHeader({
  filters,
  funnelBadge,
  dataSource,
  realtimePulse,
  onUpdateFilters,
  onResetFilters,
  onExport,
  onOpenGuide,
}: DashboardHeaderProps) {
  const originOptions = getAvailableOrigins(filters.funnel);
  const campaignOptions = getAvailableCampaigns(filters.origin, filters.funnel);
  const isOrganicOnly = isOrganicoOrigin(filters.origin);
  const facultyOptions = getAvailableFaculties(filters.campus, filters.funnel);
  const careerOptions = getAvailableCareers(
    filters.campus,
    filters.faculty,
    filters.funnel
  );
  const advisorOptions = getAvailableAdvisors(filters.campus, filters.funnel);
  const activeCount = countActiveFilters(filters);

  return (
    <header className="sticky top-0 z-30 bg-canvas/95 backdrop-blur-sm">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-col gap-3.5">
        {/* Top Identity Row */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-navy-exec text-white flex items-center justify-center shadow-[0_4px_24px_rgba(15,41,74,0.08)] shrink-0">
              <span
                className="material-symbols-outlined text-[22px]"
                aria-hidden="true"
              >
                hub
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="font-display text-lg font-bold text-indigo-deep tracking-tight">
                  UPeU · Conecta CRM Analytics
                </h1>
                <span
                  title={
                    dataSource === "supabase"
                      ? "Conectado en vivo a Supabase Realtime"
                      : "Servicios Supabase listos (ejecutando en modo demostración local; configura .env.local para conectar tu proyecto)"
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-soft text-emerald-text text-xs font-semibold"
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full bg-emerald-win ${
                      realtimePulse ? "animate-ping" : ""
                    }`}
                    aria-hidden="true"
                  />
                  {dataSource === "supabase"
                    ? "Supabase Realtime"
                    : "Supabase Realtime · Demo"}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-noa-soft text-noa-violet text-xs font-semibold">
                  <span
                    className="material-symbols-outlined text-[14px]"
                    aria-hidden="true"
                  >
                    auto_awesome
                  </span>
                  {filters.funnel === "all"
                    ? `Vista Consolidada · ${funnelBadge}`
                    : funnelBadge}
                </span>
              </div>
              <p className="text-xs text-slate-muted mt-0.5">
                Tablero Ejecutivo Multi-Embudo · Universidad Peruana Unión ·
                Sincronizado con Lamb Admisión
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <span
              className={`hidden xl:inline-flex px-3.5 py-1.5 rounded-full text-xs font-medium tabular-nums shadow-exec ${
                filters.comparePrevious
                  ? "bg-card text-slate-sub"
                  : "bg-surface-soft text-slate-muted"
              }`}
            >
              {filters.comparePrevious
                ? "Comparativo vs. periodo anterior activo"
                : "Comparativo desactivado"}
            </span>
            <button
              type="button"
              onClick={onOpenGuide}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-card text-indigo-deep border border-surface-soft text-xs font-semibold shadow-exec hover:border-noa-violet/40 hover:text-noa-violet active:scale-[0.99] transition cursor-pointer"
            >
              <span
                className="material-symbols-outlined text-[16px] text-noa-violet"
                aria-hidden="true"
              >
                menu_book
              </span>
              Guía de lectura
            </button>
            <button
              type="button"
              onClick={onExport}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-navy-exec text-white text-xs font-semibold shadow-[0_4px_24px_rgba(15,41,74,0.12)] hover:opacity-95 active:scale-[0.99] transition cursor-pointer"
            >
              <span
                className="material-symbols-outlined text-[16px]"
                aria-hidden="true"
              >
                ios_share
              </span>
              Exportar Ejecutivo
            </button>
          </div>
        </div>

        {/* Executive Two-Row Cascading Filter Panel */}
        <div className="bg-card rounded-3xl p-3.5 shadow-exec flex flex-col gap-2.5">
          {/* Fila 1: Contexto Principal */}
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="hidden xl:inline-flex items-center text-[10px] font-bold uppercase tracking-wider text-slate-muted px-1.5">
              Contexto
            </span>

            {/* 1. Date Range Picker Dinámico (UTC-5 Perú) */}
            <DateRangePickerPopover
              preset={filters.datePreset}
              dateFrom={filters.dateFrom}
              dateTo={filters.dateTo}
              comparePrevious={filters.comparePrevious}
              onApply={(next) => onUpdateFilters(next)}
            />

            {/* 2. Embudo / Secuencia (Solo los 2 embudos reales: EAD y Pregrado Pauta Digital) */}
            <FilterDropdown
              label="Embudo o Secuencia"
              icon="filter_alt"
              value={filters.funnel}
              options={FUNNEL_OPTIONS}
              onChange={(funnel) => onUpdateFilters({ funnel })}
              variant="violet"
              menuWidthClass="w-[330px]"
              maxTriggerWidthClass="max-w-[270px]"
            />

            {/* 3. Campus */}
            <FilterDropdown
              label="Campus"
              prefix="Campus"
              icon="location_on"
              value={filters.campus}
              options={CAMPUS_OPTIONS}
              onChange={(campus) => onUpdateFilters({ campus })}
              menuWidthClass="w-64"
              maxTriggerWidthClass="max-w-[180px]"
            />
          </div>

          {/* Subtle executive divider */}
          <div className="h-px bg-surface-soft w-full" />

          {/* Fila 2: Segmentación Comercial y Académica */}
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="hidden xl:inline-flex items-center text-[10px] font-bold uppercase tracking-wider text-slate-muted px-1.5">
              Segmento
            </span>

            {/* 4. Tipo de Tráfico (Origen + subcanales) */}
            <FilterDropdown
              label="Tipo de Tráfico"
              prefix="Tráfico"
              icon="podcasts"
              value={filters.origin}
              options={originOptions}
              onChange={(origin) => onUpdateFilters({ origin })}
              searchable
              searchPlaceholder="Filtrar canal o subcanal..."
              menuWidthClass="w-80"
              maxTriggerWidthClass="max-w-[220px]"
            />

            {/* 4b. Pauta / Campaña (utm_campaign + utm_content multiselección) */}
            <CampaignFilterDropdown
              selectedCampaigns={filters.campaigns}
              options={campaignOptions}
              isOrganicOnly={isOrganicOnly}
              onChange={(campaigns) => onUpdateFilters({ campaigns })}
            />

            {/* 5. Facultad -> Carrera encadenados */}
            <div className="inline-flex flex-wrap items-center gap-1 bg-canvas rounded-full px-2 py-1 border border-transparent hover:border-navy-exec/15 transition">
              <FilterDropdown
                label="Facultad"
                icon="school"
                value={filters.faculty}
                options={facultyOptions}
                onChange={(faculty) => onUpdateFilters({ faculty })}
                variant="inline"
                menuWidthClass="w-72"
                maxTriggerWidthClass="max-w-[180px]"
              />
              <span
                className="text-slate-muted text-xs select-none"
                aria-hidden="true"
              >
                →
              </span>
              <FilterDropdown
                label="Carrera o Programa"
                value={filters.career}
                options={careerOptions}
                onChange={(career) => onUpdateFilters({ career })}
                variant="inline"
                searchable
                searchPlaceholder="Buscar carrera o maestría..."
                menuWidthClass="w-80"
                maxTriggerWidthClass="max-w-[210px]"
              />
            </div>

            {/* 6. Asesor Comercial (con buscador interno) */}
            <FilterDropdown
              label="Asesor Comercial"
              prefix="Asesor"
              icon="person"
              value={filters.advisor}
              options={advisorOptions}
              onChange={(advisor) => onUpdateFilters({ advisor })}
              searchable
              searchPlaceholder="Buscar asesor o campus..."
              align="right"
              menuWidthClass="w-80"
              maxTriggerWidthClass="max-w-[190px]"
            />

            {/* 7. Píldora roja Limpiar filtros (N) */}
            {activeCount > 0 && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-coral-soft text-coral-text text-xs font-bold hover:bg-coral-alert hover:text-white transition cursor-pointer ml-auto"
              >
                <span
                  className="material-symbols-outlined text-[15px]"
                  aria-hidden="true"
                >
                  filter_alt_off
                </span>
                Limpiar filtros ({activeCount})
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
