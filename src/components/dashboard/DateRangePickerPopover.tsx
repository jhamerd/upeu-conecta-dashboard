"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  DATE_PRESETS,
  buildMonthCalendarGrid,
  diffDaysInclusive,
  formatDateRangePillLabel,
  formatMonthYearEs,
  getTodayLimaIso,
  normalizeDateOrder,
  parseIsoDate,
  resolvePresetRange,
} from "@/lib/dateRange";
import type { DateRangePreset } from "@/types/dashboard";

interface DateRangePickerPopoverProps {
  preset: DateRangePreset;
  dateFrom: string;
  dateTo: string;
  comparePrevious: boolean;
  onApply: (next: {
    datePreset: DateRangePreset;
    dateFrom: string;
    dateTo: string;
    comparePrevious: boolean;
  }) => void;
}

const WEEKDAYS_ES = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sa", "Do"];

export function DateRangePickerPopover({
  preset,
  dateFrom,
  dateTo,
  comparePrevious,
  onApply,
}: DateRangePickerPopoverProps) {
  const [open, setOpen] = useState(false);
  const [draftPreset, setDraftPreset] = useState<DateRangePreset>(preset);
  const [draftFrom, setDraftFrom] = useState<string>(dateFrom);
  const [draftTo, setDraftTo] = useState<string>(dateTo);
  const [draftCompare, setDraftCompare] = useState<boolean>(comparePrevious);
  const [selectingEnd, setSelectingEnd] = useState<boolean>(false);
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);

  const initialAnchor = parseIsoDate(dateTo || getTodayLimaIso());
  const [viewYear, setViewYear] = useState<number>(initialAnchor.getUTCFullYear());
  const [viewMonth, setViewMonth] = useState<number>(initialAnchor.getUTCMonth());

  const containerRef = useRef<HTMLDivElement | null>(null);
  const todayLima = useMemo(() => getTodayLimaIso(), []);

  // Sync draft state when opening popover
  const handleToggleOpen = () => {
    if (!open) {
      setDraftPreset(preset);
      setDraftFrom(dateFrom);
      setDraftTo(dateTo);
      setDraftCompare(comparePrevious);
      setSelectingEnd(false);
      setHoveredDay(null);
      const anchor = parseIsoDate(dateTo || todayLima);
      setViewYear(anchor.getUTCFullYear());
      setViewMonth(anchor.getUTCMonth());
    }
    setOpen((prev) => !prev);
  };

  // Click outside + Escape close
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const calendarCells = useMemo(
    () => buildMonthCalendarGrid(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const pillLabel = useMemo(
    () => formatDateRangePillLabel(preset, dateFrom, dateTo),
    [preset, dateFrom, dateTo]
  );

  const draftDaysCount = useMemo(
    () => diffDaysInclusive(draftFrom, draftTo),
    [draftFrom, draftTo]
  );

  const handleQuickPresetClick = (
    presetKey: Exclude<DateRangePreset, "custom">
  ) => {
    const resolved = resolvePresetRange(presetKey, todayLima);
    setDraftPreset(presetKey);
    setDraftFrom(resolved.dateFrom);
    setDraftTo(resolved.dateTo);
    setSelectingEnd(false);
    onApply({
      datePreset: presetKey,
      dateFrom: resolved.dateFrom,
      dateTo: resolved.dateTo,
      comparePrevious: draftCompare,
    });
    setOpen(false);
  };

  const handleDayClick = (iso: string) => {
    setDraftPreset("custom");
    if (!selectingEnd) {
      setDraftFrom(iso);
      setDraftTo(iso);
      setSelectingEnd(true);
    } else {
      const ordered = normalizeDateOrder(draftFrom, iso);
      setDraftFrom(ordered.dateFrom);
      setDraftTo(ordered.dateTo);
      setSelectingEnd(false);
      setHoveredDay(null);
    }
  };

  const handleManualInput = (field: "from" | "to", value: string) => {
    if (!value) return;
    setDraftPreset("custom");
    setSelectingEnd(false);
    if (field === "from") {
      setDraftFrom(value);
      if (value > draftTo) setDraftTo(value);
      const parsed = parseIsoDate(value);
      setViewYear(parsed.getUTCFullYear());
      setViewMonth(parsed.getUTCMonth());
    } else {
      setDraftTo(value);
      if (value < draftFrom) setDraftFrom(value);
      const parsed = parseIsoDate(value);
      setViewYear(parsed.getUTCFullYear());
      setViewMonth(parsed.getUTCMonth());
    }
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleApplyCustom = () => {
    const ordered = normalizeDateOrder(draftFrom, draftTo);
    onApply({
      datePreset: draftPreset,
      dateFrom: ordered.dateFrom,
      dateTo: ordered.dateTo,
      comparePrevious: draftCompare,
    });
    setOpen(false);
  };

  // Visual preview bounds while user hovers second date
  const visualBounds = useMemo(() => {
    if (selectingEnd && hoveredDay) {
      return normalizeDateOrder(draftFrom, hoveredDay);
    }
    return normalizeDateOrder(draftFrom, draftTo);
  }, [selectingEnd, hoveredDay, draftFrom, draftTo]);

  return (
    <div ref={containerRef} className="relative">
      {/* Trigger Pill */}
      <button
        type="button"
        onClick={handleToggleOpen}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold transition cursor-pointer border ${
          open
            ? "bg-navy-exec text-white border-navy-exec shadow-[0_6px_20px_rgba(15,41,74,0.16)]"
            : "bg-canvas text-indigo-deep border-transparent hover:border-navy-exec/20 hover:bg-surface-soft/80"
        }`}
      >
        <span
          className={`material-symbols-outlined text-[16px] ${
            open ? "text-white" : "text-navy-exec"
          }`}
          aria-hidden="true"
        >
          calendar_month
        </span>
        <span className="tabular-nums whitespace-nowrap">{pillLabel}</span>
        {comparePrevious && (
          <span
            className={`hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
              open
                ? "bg-white/15 text-white"
                : "bg-emerald-soft text-emerald-text"
            }`}
          >
            vs. ant.
          </span>
        )}
        <span
          className={`material-symbols-outlined text-[16px] transition-transform duration-200 ${
            open ? "rotate-180 text-white" : "text-slate-muted"
          }`}
          aria-hidden="true"
        >
          expand_more
        </span>
      </button>

      {/* Two-Column Date Range Popover */}
      {open && (
        <div
          role="dialog"
          aria-label="Selector de rango de fechas (UTC-5 Perú)"
          className="absolute left-0 top-full mt-2.5 z-50 w-[min(92vw,630px)] rounded-2xl bg-card border border-surface-soft shadow-[0_20px_50px_rgba(15,41,74,0.14)] overflow-hidden"
        >
          <div className="grid grid-cols-1 md:grid-cols-12">
            {/* Left Column: 9 Quick Presets (1-click) */}
            <div className="md:col-span-5 bg-canvas/70 p-3.5 border-b md:border-b-0 md:border-r border-surface-soft flex flex-col gap-1">
              <div className="flex items-center justify-between px-2 pb-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-muted">
                  Presets rápidos
                </span>
                <span className="text-[10px] font-semibold text-navy-exec bg-card px-2 py-0.5 rounded-full">
                  UTC-5 Perú
                </span>
              </div>
              <div className="flex flex-col gap-0.5 max-h-[300px] overflow-y-auto">
                {DATE_PRESETS.map((item) => {
                  const isActive = draftPreset === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => handleQuickPresetClick(item.key)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs transition cursor-pointer text-left ${
                        isActive
                          ? "bg-navy-exec text-white font-semibold shadow-sm"
                          : "text-indigo-deep font-medium hover:bg-card"
                      }`}
                    >
                      <span className="truncate">{item.label}</span>
                      {isActive && (
                        <span
                          className="material-symbols-outlined text-[15px] shrink-0"
                          aria-hidden="true"
                        >
                          check
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Custom Range Inputs + Interactive Calendar */}
            <div className="md:col-span-7 p-4 flex flex-col justify-between gap-3.5 bg-card">
              {/* Manual Date Inputs */}
              <div className="grid grid-cols-2 gap-2.5">
                <label className="flex flex-col gap-1">
                  <span className="text-[10px] font-bold uppercase tracking-wide text-slate-muted">
                    Desde
                  </span>
                  <input
                    type="date"
                    value={draftFrom}
                    onChange={(e) => handleManualInput("from", e.target.value)}
                    className="w-full rounded-xl bg-canvas border border-surface-soft px-2.5 py-1.5 text-xs font-semibold text-indigo-deep tabular-nums focus:outline-none focus:border-navy-exec/50"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[10px] font-bold uppercase tracking-wide text-slate-muted">
                    Hasta
                  </span>
                  <input
                    type="date"
                    value={draftTo}
                    onChange={(e) => handleManualInput("to", e.target.value)}
                    className="w-full rounded-xl bg-canvas border border-surface-soft px-2.5 py-1.5 text-xs font-semibold text-indigo-deep tabular-nums focus:outline-none focus:border-navy-exec/50"
                  />
                </label>
              </div>

              {/* Visual Calendar */}
              <div className="rounded-2xl bg-canvas/60 p-3">
                <div className="flex items-center justify-between mb-2.5">
                  <button
                    type="button"
                    onClick={handlePrevMonth}
                    aria-label="Mes anterior"
                    className="w-7 h-7 rounded-full hover:bg-card flex items-center justify-center text-slate-sub transition cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[17px]">
                      chevron_left
                    </span>
                  </button>
                  <span className="font-display text-xs font-bold text-indigo-deep">
                    {formatMonthYearEs(viewYear, viewMonth)}
                  </span>
                  <button
                    type="button"
                    onClick={handleNextMonth}
                    aria-label="Mes siguiente"
                    className="w-7 h-7 rounded-full hover:bg-card flex items-center justify-center text-slate-sub transition cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[17px]">
                      chevron_right
                    </span>
                  </button>
                </div>

                {/* Weekday Headers */}
                <div className="grid grid-cols-7 gap-0.5 mb-1">
                  {WEEKDAYS_ES.map((wd) => (
                    <div
                      key={wd}
                      className="text-center text-[10px] font-bold text-slate-muted py-1"
                    >
                      {wd}
                    </div>
                  ))}
                </div>

                {/* Calendar Days Grid */}
                <div className="grid grid-cols-7 gap-y-0.5">
                  {calendarCells.map((cell) => {
                    const isStart = cell.iso === visualBounds.dateFrom;
                    const isEnd = cell.iso === visualBounds.dateTo;
                    const isInRange =
                      cell.iso > visualBounds.dateFrom &&
                      cell.iso < visualBounds.dateTo;
                    const isToday = cell.iso === todayLima;

                    return (
                      <button
                        key={cell.iso}
                        type="button"
                        onClick={() => handleDayClick(cell.iso)}
                        onMouseEnter={() => {
                          if (selectingEnd) setHoveredDay(cell.iso);
                        }}
                        className={`h-8 text-[11px] tabular-nums flex items-center justify-center transition cursor-pointer relative ${
                          isStart || isEnd
                            ? "bg-navy-exec text-white font-bold rounded-xl z-10 shadow-sm"
                            : isInRange
                            ? "bg-noa-soft/80 text-noa-violet font-semibold rounded-none"
                            : cell.inCurrentMonth
                            ? "text-indigo-deep font-medium hover:bg-card rounded-xl"
                            : "text-slate-muted/45 hover:bg-card/60 rounded-xl"
                        }`}
                      >
                        {cell.day}
                        {isToday && !isStart && !isEnd && (
                          <span className="absolute bottom-1 w-1 h-1 rounded-full bg-emerald-win" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Compare Previous Period Toggle */}
              <div className="flex items-center justify-between gap-3 rounded-xl bg-canvas px-3 py-2">
                <div className="flex items-center gap-2">
                  <span
                    className="material-symbols-outlined text-[16px] text-noa-violet"
                    aria-hidden="true"
                  >
                    compare_arrows
                  </span>
                  <span className="text-xs font-medium text-indigo-deep">
                    Comparar vs. periodo anterior
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={draftCompare}
                  onClick={() => setDraftCompare((prev) => !prev)}
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                    draftCompare ? "bg-emerald-win" : "bg-slate-muted/35"
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                      draftCompare ? "translate-x-[18px]" : "translate-x-[3px]"
                    }`}
                  />
                </button>
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-surface-soft">
                <span className="text-[11px] font-medium text-slate-muted tabular-nums">
                  {selectingEnd
                    ? "Selecciona fecha fin o aplica 1 día"
                    : `${draftDaysCount} ${
                        draftDaysCount === 1 ? "día" : "días"
                      } en rango`}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="px-3 py-1.5 rounded-full text-xs font-medium text-slate-sub hover:bg-canvas transition cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyCustom}
                    className="px-4 py-1.5 rounded-full bg-navy-exec text-white text-xs font-semibold shadow-sm hover:opacity-95 transition cursor-pointer"
                  >
                    Aplicar rango
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
