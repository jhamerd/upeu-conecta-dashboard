"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { AdPlatform, UtmCampaignOption } from "@/types/dashboard";

interface CampaignFilterDropdownProps {
  selectedCampaigns: string[];
  options: UtmCampaignOption[];
  isOrganicOnly: boolean;
  onChange: (nextCampaigns: string[]) => void;
}

const PLATFORM_BADGE_CLS: Record<AdPlatform, string> = {
  "Meta Ads": "bg-cold-soft text-cold-text",
  "Google Ads": "bg-emerald-soft text-emerald-text",
  "TikTok Ads": "bg-amber-soft text-amber-text",
};

function normalizeSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function CampaignFilterDropdown({
  selectedCampaigns,
  options,
  isOrganicOnly,
  onChange,
}: CampaignFilterDropdownProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      const t = setTimeout(() => searchInputRef.current?.focus(), 20);
      return () => clearTimeout(t);
    }
    setQuery("");
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const filteredOptions = useMemo(() => {
    const q = normalizeSearch(query.trim());
    if (!q) return options;
    return options.filter((opt) => {
      const haystack = normalizeSearch(
        `${opt.label} ${opt.utmCampaign} ${opt.utmContent} ${opt.platform} ${opt.keywords.join(" ")}`
      );
      return haystack.includes(q);
    });
  }, [options, query]);

  const selectedSet = useMemo(
    () => new Set(selectedCampaigns),
    [selectedCampaigns]
  );

  const toggleCampaign = (utmCampaign: string) => {
    const next = new Set(selectedCampaigns);
    if (next.has(utmCampaign)) {
      next.delete(utmCampaign);
    } else {
      next.add(utmCampaign);
    }
    onChange(Array.from(next));
  };

  const handleSelectMatches = () => {
    const next = new Set(selectedCampaigns);
    for (const opt of filteredOptions) {
      next.add(opt.utmCampaign);
    }
    onChange(Array.from(next));
  };

  const handleClearSelection = () => {
    onChange([]);
  };

  const triggerText = useMemo(() => {
    if (selectedCampaigns.length === 0) return "Todas";
    if (selectedCampaigns.length === 1) {
      const found = options.find((o) => o.utmCampaign === selectedCampaigns[0]);
      return found ? found.label : selectedCampaigns[0];
    }
    return `${selectedCampaigns.length} pautas seleccionadas`;
  }, [selectedCampaigns, options]);

  const isFiltered = selectedCampaigns.length > 0;

  return (
    <div ref={containerRef} className="relative">
      {/* Trigger Pill */}
      <button
        type="button"
        aria-label="Filtrar por Pauta o Campaña (utm_campaign)"
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs transition cursor-pointer ${
          isFiltered ? "font-semibold" : "font-medium"
        } ${
          open
            ? "bg-navy-exec text-white border-navy-exec shadow-[0_6px_20px_rgba(15,41,74,0.14)]"
            : isFiltered
            ? "bg-navy-exec/[0.06] text-navy-exec border-navy-exec/20 hover:bg-navy-exec/10"
            : "bg-canvas text-indigo-deep border-transparent hover:border-navy-exec/20 hover:bg-surface-soft/80"
        }`}
      >
        <span
          className={`material-symbols-outlined text-[15px] shrink-0 ${
            open
              ? "text-white"
              : isFiltered
              ? "text-navy-exec"
              : "text-slate-muted"
          }`}
          aria-hidden="true"
        >
          campaign
        </span>
        <span className="truncate max-w-[230px]">
          <span
            className={`mr-1 ${
              open
                ? "text-white/75 font-normal"
                : "text-slate-muted font-normal"
            }`}
          >
            Pauta / Campaña:
          </span>
          {triggerText}
        </span>
        {selectedCampaigns.length > 0 && (
          <span
            className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold tabular-nums shrink-0 ${
              open
                ? "bg-white/20 text-white"
                : "bg-navy-exec text-white"
            }`}
          >
            {selectedCampaigns.length}
          </span>
        )}
        <span
          className={`material-symbols-outlined text-[15px] shrink-0 transition-transform duration-200 ${
            open ? "rotate-180 text-white" : "text-slate-muted"
          }`}
          aria-hidden="true"
        >
          expand_more
        </span>
      </button>

      {/* Multi-select Popover */}
      {open && (
        <div
          role="dialog"
          aria-label="Selector de Pautas y Campañas (utm_campaign / utm_content)"
          className="absolute left-0 top-full mt-2 z-50 w-[min(92vw,390px)] rounded-2xl bg-card border border-surface-soft shadow-[0_18px_46px_rgba(15,41,74,0.14)] overflow-hidden"
        >
          {/* Search Input Header */}
          <div className="p-3 border-b border-surface-soft bg-canvas/60 flex flex-col gap-2">
            <div className="relative flex items-center">
              <span
                className="material-symbols-outlined text-[16px] text-slate-muted absolute left-2.5 pointer-events-none"
                aria-hidden="true"
              >
                search
              </span>
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                disabled={isOrganicOnly}
                placeholder='Buscar: "Sistemas", "Enfermería", "Cyber", "TikTok"...'
                className="w-full rounded-xl bg-card border border-surface-soft pl-8 pr-7 py-2 text-xs text-indigo-deep placeholder:text-slate-muted/70 focus:outline-none focus:border-navy-exec/45 disabled:opacity-50"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Limpiar búsqueda de campañas"
                  className="absolute right-2 text-slate-muted hover:text-indigo-deep cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[15px]">
                    close
                  </span>
                </button>
              )}
            </div>

            {/* Quick Bulk Controls */}
            {!isOrganicOnly && (
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-slate-muted font-medium tabular-nums">
                  {filteredOptions.length}{" "}
                  {filteredOptions.length === 1
                    ? "pauta disponible"
                    : "pautas disponibles"}{" "}
                  · <code className="text-[10px]">utm_campaign</code>
                </span>
                <div className="flex items-center gap-2">
                  {filteredOptions.length > 0 && (
                    <button
                      type="button"
                      onClick={handleSelectMatches}
                      className="font-semibold text-noa-violet hover:underline cursor-pointer"
                    >
                      {query.trim()
                        ? `Marcar (${filteredOptions.length})`
                        : "Marcar todas"}
                    </button>
                  )}
                  {selectedCampaigns.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearSelection}
                      className="font-semibold text-coral-text hover:underline cursor-pointer"
                    >
                      Limpiar
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Campaigns Checkbox List */}
          <div className="max-h-72 overflow-y-auto p-2 flex flex-col gap-1">
            {isOrganicOnly ? (
              <div className="px-4 py-6 text-center flex flex-col items-center gap-1.5">
                <span
                  className="material-symbols-outlined text-[24px] text-slate-muted/70"
                  aria-hidden="true"
                >
                  eco
                </span>
                <p className="text-xs font-semibold text-indigo-deep">
                  Origen Orgánico seleccionado
                </p>
                <p className="text-[11px] text-slate-muted leading-relaxed">
                  Cambia <strong>Tráfico</strong> a <em>Todos</em> o a una red de{" "}
                  <em>Pauta Digital</em> para filtrar campañas{" "}
                  <code>utm_campaign</code>.
                </p>
              </div>
            ) : filteredOptions.length === 0 ? (
              <div className="px-4 py-6 text-center text-xs text-slate-muted">
                No se encontraron pautas para &ldquo;{query}&rdquo;
              </div>
            ) : (
              filteredOptions.map((camp) => {
                const checked = selectedSet.has(camp.utmCampaign);
                return (
                  <button
                    key={camp.utmCampaign}
                    type="button"
                    role="option"
                    aria-selected={checked}
                    onClick={() => toggleCampaign(camp.utmCampaign)}
                    className={`w-full flex items-start gap-2.5 p-2.5 rounded-xl text-left transition cursor-pointer ${
                      checked
                        ? "bg-canvas ring-1 ring-navy-exec/15"
                        : "hover:bg-canvas/70"
                    }`}
                  >
                    {/* Custom Checkbox */}
                    <span
                      className={`mt-0.5 w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition ${
                        checked
                          ? "bg-navy-exec border-navy-exec text-white"
                          : "bg-card border-slate-muted/35"
                      }`}
                      aria-hidden="true"
                    >
                      {checked && (
                        <span className="material-symbols-outlined text-[13px]">
                          check
                        </span>
                      )}
                    </span>

                    {/* Campaign Info */}
                    <div className="min-w-0 flex-1 flex flex-col gap-1">
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`text-xs leading-snug ${
                            checked
                              ? "font-bold text-navy-exec"
                              : "font-semibold text-indigo-deep"
                          }`}
                        >
                          {camp.label}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${PLATFORM_BADGE_CLS[camp.platform]}`}
                        >
                          {camp.platform}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-muted truncate tabular-nums">
                        <span className="truncate font-mono">
                          {camp.utmCampaign}
                        </span>
                        <span>·</span>
                        <span className="truncate opacity-80">
                          {camp.utmContent}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
