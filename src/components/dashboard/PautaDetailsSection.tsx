"use client";

import { useMemo, useState } from "react";
import { REAL_META_ADS_BY_UTM } from "@/services/dashboard/metaAdsMetrics";
import type { PautaDetailsData, PautaLeadDetailRow } from "@/types/dashboard";

interface PautaDetailsSectionProps {
  details: PautaDetailsData;
  selectedCampaigns: string[];
  selectedCareer: string;
  onToggleCampaign: (utmCampaign: string) => void;
  onSelectCareer: (careerCode: string) => void;
}

type DetailTab = "campaigns" | "schools_search" | "leads";

const PAGE_SIZE = 15;

function formatLimaDateTime(iso: string): string {
  try {
    const dt = new Date(iso);
    return new Intl.DateTimeFormat("es-PE", {
      timeZone: "America/Lima",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(dt);
  } catch {
    return iso.slice(0, 16);
  }
}

function getStageBadgeCls(lead: PautaLeadDetailRow): string {
  if (lead.exitStatus === "descartado") {
    return "bg-coral-soft text-coral-text";
  }
  if (lead.exitStatus === "proxima_convocatoria") {
    return "bg-amber-soft text-amber-text";
  }
  if (lead.stageOrder >= 5) {
    return "bg-emerald-soft text-emerald-text";
  }
  if (lead.stageOrder === 4) {
    return "bg-noa-soft text-noa-violet";
  }
  if (lead.stageOrder === 3) {
    return "bg-cold-soft text-cold-text";
  }
  return "bg-surface-soft text-slate-sub";
}

function normalizeSearch(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function PautaDetailsSection({
  details,
  selectedCampaigns,
  selectedCareer,
  onToggleCampaign,
  onSelectCareer,
}: PautaDetailsSectionProps) {
  const [activeTab, setActiveTab] = useState<DetailTab>("campaigns");
  const [leadSearch, setLeadSearch] = useState("");
  const [page, setPage] = useState(1);

  const selectedCampaignSet = useMemo(
    () => new Set(selectedCampaigns),
    [selectedCampaigns]
  );

  const filteredLeads = useMemo(() => {
    const q = normalizeSearch(leadSearch.trim());
    if (!q) return details.leads;
    return details.leads.filter((l) => {
      const hay = normalizeSearch(
        `${l.conectaLeadId} ${l.fullName} ${l.phone} ${l.schoolLabel} ${l.modality ?? ""} ${l.campusLabel} ${l.stageName} ${l.opportunitiesRaw} ${l.advisorName} ${l.utmCampaign ?? ""} ${l.utmSource ?? ""} ${l.utmTerm ?? ""} ${l.sourceFile ?? ""}`
      );
      return hay.includes(q);
    });
  }, [details.leads, leadSearch]);

  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageLeads = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredLeads.slice(start, start + PAGE_SIZE);
  }, [filteredLeads, safePage]);

  const handleJumpToSearchTerm = (term: string) => {
    setLeadSearch(term);
    setPage(1);
    setActiveTab("leads");
  };

  return (
    <section
      aria-label="Detalle de Pautas, Escuelas y Leads Reales"
      className="bg-card rounded-3xl p-7 shadow-exec flex flex-col gap-6"
    >
      {/* Header + Pill Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-navy-exec text-white flex items-center justify-center shrink-0">
            <span
              className="material-symbols-outlined text-[20px]"
              aria-hidden="true"
            >
              table_chart
            </span>
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display text-base font-bold text-indigo-deep">
                Detalle Operativo de Pautas, Escuelas y Leads (Conecta CRM)
              </h2>
              <span className="px-3 py-0.5 rounded-full bg-emerald-soft text-emerald-text text-xs font-bold tabular-nums">
                {details.totalMatchedLeads.toLocaleString("en-US")} registros en Supabase
              </span>
            </div>
            <p className="text-xs text-slate-muted mt-0.5">
              Datos consolidados de Meta Ads (EAD, FIA, FCE, Juliaca, Tarapoto, PRE) y Google Search · Clic en una fila para filtrar todo el tablero
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Vistas detalladas de pauta"
          className="inline-flex flex-wrap items-center gap-1 bg-canvas p-1.5 rounded-full"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "campaigns"}
            onClick={() => setActiveTab("campaigns")}
            className={
              activeTab === "campaigns"
                ? "px-4 py-1.5 rounded-full bg-navy-exec text-white text-xs font-semibold cursor-pointer transition"
                : "px-4 py-1.5 rounded-full text-slate-sub text-xs font-medium hover:text-indigo-deep cursor-pointer transition"
            }
          >
            Campañas UTM ({details.campaigns.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "schools_search"}
            onClick={() => setActiveTab("schools_search")}
            className={
              activeTab === "schools_search"
                ? "px-4 py-1.5 rounded-full bg-navy-exec text-white text-xs font-semibold cursor-pointer transition"
                : "px-4 py-1.5 rounded-full text-slate-sub text-xs font-medium hover:text-indigo-deep cursor-pointer transition"
            }
          >
            Escuelas, Modalidades y Search
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "leads"}
            onClick={() => setActiveTab("leads")}
            className={
              activeTab === "leads"
                ? "px-4 py-1.5 rounded-full bg-navy-exec text-white text-xs font-semibold cursor-pointer transition"
                : "px-4 py-1.5 rounded-full text-slate-sub text-xs font-medium hover:text-indigo-deep cursor-pointer transition"
            }
          >
            Explorador de Leads ({details.leads.length.toLocaleString("en-US")})
          </button>
        </div>
      </div>

      {/* TAB 1: CAMPAÑAS UTM */}
      {activeTab === "campaigns" && (
        <div className="overflow-x-auto rounded-2xl border border-surface-soft">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="bg-canvas text-[11px] font-bold uppercase tracking-wide text-slate-muted">
                <th className="py-3 px-4">Campaña UTM</th>
                <th className="py-3 px-3">Plataforma</th>
                <th className="py-3 px-3">Embudo / Origen</th>
                <th className="py-3 px-3 text-right">Inversión ($)</th>
                <th className="py-3 px-3 text-right">CPL Meta</th>
                <th className="py-3 px-3 text-right">Leads</th>
                <th className="py-3 px-3 text-right">Sin trabajar</th>
                <th className="py-3 px-3 text-right">Contactados</th>
                <th className="py-3 px-3 text-right">Interesados</th>
                <th className="py-3 px-3 text-right">Inscritos</th>
                <th className="py-3 px-3 text-right">Descart.</th>
                <th className="py-3 px-4 text-right">Contactabilidad</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-soft text-xs tabular-nums">
              {details.campaigns.length === 0 ? (
                <tr>
                  <td
                    colSpan={12}
                    className="py-10 text-center text-slate-muted"
                  >
                    No hay campañas registradas para la combinación de filtros actual.
                  </td>
                </tr>
              ) : (
                details.campaigns.map((c) => {
                  const isSelected = selectedCampaignSet.has(c.utmCampaign);
                  const meta = REAL_META_ADS_BY_UTM[c.utmCampaign];
                  return (
                    <tr
                      key={c.utmCampaign}
                      onClick={() => onToggleCampaign(c.utmCampaign)}
                      className={`transition cursor-pointer ${
                        isSelected
                          ? "bg-noa-soft/60"
                          : "hover:bg-canvas/80"
                      }`}
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              isSelected ? "bg-noa-violet" : "bg-navy-exec/30"
                            }`}
                          />
                          <span className="font-mono font-bold text-indigo-deep">
                            {c.utmCampaign}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            c.platform === "Google Ads"
                              ? "bg-emerald-soft text-emerald-text"
                              : "bg-cold-soft text-cold-text"
                          }`}
                        >
                          {c.platform}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-sub">
                        <span className="font-medium text-indigo-deep">
                          {c.funnelLabel}
                        </span>
                        <span className="block text-[10px] text-slate-muted">
                          {c.sourceTag}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        {meta ? (
                          <span className="font-bold text-navy-exec">
                            ${meta.spendUsd.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-canvas text-[10px] font-medium text-slate-muted">
                            Pendiente
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right">
                        {meta ? (
                          <span className="font-semibold text-emerald-text">
                            ${meta.cplMetaUsd.toFixed(2)}
                          </span>
                        ) : (
                          <span className="text-slate-muted">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-extrabold text-navy-exec">
                        {c.totalLeads.toLocaleString("en-US")}
                      </td>
                      <td className="py-3 px-3 text-right text-slate-sub">
                        {c.unmanaged.toLocaleString("en-US")}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-cold-text">
                        {c.contacted.toLocaleString("en-US")}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-noa-violet">
                        {c.interested.toLocaleString("en-US")}
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-emerald-text">
                        {c.enrolled.toLocaleString("en-US")}
                      </td>
                      <td className="py-3 px-3 text-right text-coral-text">
                        {c.discarded.toLocaleString("en-US")}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2 justify-end">
                          <div className="w-16 h-2 rounded-full bg-canvas overflow-hidden">
                            <div
                              className="h-full bg-emerald-win rounded-full"
                              style={{
                                width: `${Math.min(100, c.contactabilityPct)}%`,
                              }}
                            />
                          </div>
                          <span className="font-bold text-indigo-deep w-11 text-right">
                            {c.contactabilityPct.toFixed(1)}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 2: ESCUELAS, MODALIDADES Y GOOGLE SEARCH */}
      {activeTab === "schools_search" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Escuelas / Carreras (7 cols) */}
          <div className="lg:col-span-7 rounded-2xl bg-canvas p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-sub">
                  Escuelas Profesionales y Tipos de Pre
                </h3>
                <p className="text-[11px] text-slate-muted">
                  Top programas por volumen real de leads (clic para filtrar carrera)
                </p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-card text-[11px] font-semibold text-indigo-deep tabular-nums">
                {details.schools.length} programas
              </span>
            </div>

            <div className="flex flex-col gap-2 max-h-[420px] overflow-y-auto pr-1">
              {details.schools.slice(0, 18).map((s) => {
                const maxLeads = Math.max(1, details.schools[0]?.totalLeads ?? 1);
                const widthPct = Math.max(6, Math.round((s.totalLeads / maxLeads) * 100));
                const active = selectedCareer === s.careerCode;
                return (
                  <button
                    key={s.careerCode}
                    type="button"
                    onClick={() =>
                      onSelectCareer(active ? "all" : s.careerCode)
                    }
                    className={`rounded-xl bg-card p-3 flex flex-col gap-1.5 text-left transition cursor-pointer ${
                      active
                        ? "ring-2 ring-noa-violet"
                        : "hover:ring-1 hover:ring-navy-exec/20"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-indigo-deep truncate">
                        {s.label}
                      </span>
                      <div className="flex items-center gap-2 shrink-0 tabular-nums">
                        {s.facultyCode && (
                          <span className="px-2 py-0.5 rounded-full bg-canvas text-[10px] font-bold uppercase text-slate-sub">
                            {s.facultyCode}
                          </span>
                        )}
                        <span className="font-extrabold text-navy-exec">
                          {s.totalLeads.toLocaleString("en-US")}
                        </span>
                        <span className="text-[11px] text-emerald-text font-semibold">
                          {s.contactabilityPct.toFixed(0)}% cont.
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-2 rounded-full bg-canvas overflow-hidden">
                      <div
                        className="h-full bg-navy-exec rounded-full"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Modalidades + Términos Google Search (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            {/* Modalidades */}
            <div className="rounded-2xl bg-canvas p-5 flex flex-col gap-3">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-sub">
                Distribución por Modalidad
              </h3>
              <div className="flex flex-col gap-2.5">
                {details.modalities.map((m) => (
                  <div key={m.modality} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <span className="font-semibold text-indigo-deep">
                        {m.modality}
                      </span>
                      <span className="font-bold text-navy-exec">
                        {m.count.toLocaleString("en-US")} ({m.pct.toFixed(1)}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-card overflow-hidden">
                      <div
                        className="h-full bg-noa-violet rounded-full"
                        style={{ width: `${Math.min(100, m.pct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Google Search Keywords */}
            <div className="rounded-2xl bg-canvas p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-sub">
                    Términos de Búsqueda · Google Search
                  </h3>
                  <p className="text-[11px] text-slate-muted">
                    Top keywords (<code>utm_term</code>) · Clic para ver los leads
                  </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-soft text-emerald-text text-[11px] font-bold tabular-nums">
                  {details.searchTerms.length} términos
                </span>
              </div>

              {details.searchTerms.length === 0 ? (
                <p className="text-xs text-slate-muted py-3">
                  Sin términos <code>utm_term</code> en este corte (activa Google Search o Todos los canales).
                </p>
              ) : (
                <div className="flex flex-wrap gap-2 max-h-56 overflow-y-auto">
                  {details.searchTerms.slice(0, 20).map((t) => (
                    <button
                      key={t.term}
                      type="button"
                      onClick={() => handleJumpToSearchTerm(t.term)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-card text-xs hover:bg-navy-exec hover:text-white transition cursor-pointer shadow-xs"
                    >
                      <span className="font-medium">{t.term}</span>
                      <span className="px-1.5 py-0.5 rounded-full bg-emerald-soft text-emerald-text text-[10px] font-bold tabular-nums">
                        {t.count}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: EXPLORADOR DE LEADS REALES */}
      {activeTab === "leads" && (
        <div className="flex flex-col gap-4">
          {/* Search Bar + Counter */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[260px] max-w-md">
              <span
                className="material-symbols-outlined text-[17px] text-slate-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="text"
                value={leadSearch}
                onChange={(e) => {
                  setLeadSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Buscar por nombre, teléfono, Contact Id, escuela, campaña o término..."
                className="w-full rounded-full bg-canvas border border-surface-soft pl-9 pr-8 py-2 text-xs text-indigo-deep placeholder:text-slate-muted focus:outline-none focus:border-navy-exec/40"
              />
              {leadSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setLeadSearch("");
                    setPage(1);
                  }}
                  aria-label="Limpiar búsqueda de leads"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-muted hover:text-indigo-deep cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    close
                  </span>
                </button>
              )}
            </div>
            <span className="text-xs text-slate-sub font-medium tabular-nums">
              Mostrando{" "}
              <strong>
                {filteredLeads.length === 0
                  ? 0
                  : (safePage - 1) * PAGE_SIZE + 1}
              </strong>{" "}
              –{" "}
              <strong>
                {Math.min(safePage * PAGE_SIZE, filteredLeads.length)}
              </strong>{" "}
              de{" "}
              <strong>{filteredLeads.length.toLocaleString("en-US")}</strong>{" "}
              leads
            </span>
          </div>

          {/* Leads Table */}
          <div className="overflow-x-auto rounded-2xl border border-surface-soft">
            <table className="w-full text-left border-collapse min-w-[960px]">
              <thead>
                <tr className="bg-canvas text-[11px] font-bold uppercase tracking-wide text-slate-muted">
                  <th className="py-3 px-4">Lead / Contacto</th>
                  <th className="py-3 px-3">Escuela / Modalidad</th>
                  <th className="py-3 px-3">Sede</th>
                  <th className="py-3 px-3">Etapa CRM</th>
                  <th className="py-3 px-3">Asesor</th>
                  <th className="py-3 px-3">Campaña &amp; UTM</th>
                  <th className="py-3 px-4 text-right">Creado (-05)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-soft text-xs">
                {pageLeads.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-10 text-center text-slate-muted"
                    >
                      No se encontraron leads con ese criterio.
                    </td>
                  </tr>
                ) : (
                  pageLeads.map((lead) => (
                    <tr key={lead.id} className="hover:bg-canvas/70 transition">
                      <td className="py-3 px-4">
                        <p className="font-bold text-indigo-deep">
                          {lead.fullName}
                        </p>
                        <p className="text-[11px] text-slate-muted tabular-nums">
                          {lead.phone} ·{" "}
                          <span className="font-mono text-[10px]">
                            {lead.conectaLeadId}
                          </span>
                        </p>
                      </td>
                      <td className="py-3 px-3 max-w-[210px]">
                        <p
                          className="font-semibold text-indigo-deep truncate"
                          title={lead.schoolLabel}
                        >
                          {lead.schoolLabel}
                        </p>
                        {lead.modality && (
                          <span className="inline-flex mt-0.5 px-2 py-0.5 rounded-full bg-canvas text-[10px] font-medium text-slate-sub">
                            {lead.modality}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-sub whitespace-nowrap">
                        {lead.campusLabel}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          title={lead.opportunitiesRaw}
                          className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${getStageBadgeCls(
                            lead
                          )}`}
                        >
                          {lead.stageName}
                        </span>
                        <p className="text-[10px] text-slate-muted mt-0.5 truncate max-w-[180px]">
                          {lead.funnelName}
                        </p>
                      </td>
                      <td className="py-3 px-3 text-indigo-deep font-medium max-w-[160px] truncate" title={lead.advisorName}>
                        {lead.advisorName}
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-mono text-[11px] font-bold text-navy-exec">
                          {lead.utmCampaign ?? "—"}
                        </span>
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-muted mt-0.5 flex-wrap">
                          <span>{lead.utmSource ?? "directo"}</span>
                          {lead.utmTerm && (
                            <span className="px-1.5 py-0.2 rounded bg-emerald-soft text-emerald-text font-medium">
                              &ldquo;{lead.utmTerm}&rdquo;
                            </span>
                          )}
                          {lead.utmContent && (
                            <span className="opacity-80">{lead.utmContent}</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right text-[11px] text-slate-sub tabular-nums whitespace-nowrap">
                        {formatLimaDateTime(lead.createdAtIso)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-xs text-slate-muted tabular-nums">
                Página <strong>{safePage}</strong> de{" "}
                <strong>{totalPages}</strong>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3.5 py-1.5 rounded-full bg-canvas text-xs font-semibold text-indigo-deep disabled:opacity-40 hover:bg-surface-soft transition cursor-pointer disabled:cursor-not-allowed"
                >
                  ← Anterior
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3.5 py-1.5 rounded-full bg-navy-exec text-xs font-semibold text-white disabled:opacity-40 hover:opacity-95 transition cursor-pointer disabled:cursor-not-allowed"
                >
                  Siguiente →
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
