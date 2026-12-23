// ============================================================================
// Peru Timezone (UTC-5 / America/Lima) Date Range Utilities
// ============================================================================

import type { DateRangePreset } from "@/types/dashboard";

const MONTHS_ES_SHORT = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
];

const MONTHS_ES_LONG = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

export const CONVOCATORIA_START_ISO = "2026-06-01";

/**
 * Returns today's YYYY-MM-DD in America/Lima (UTC-5) reliably across SSR & browser.
 */
export function getTodayLimaIso(referenceDate: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Lima",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(referenceDate);
}

/**
 * Parses YYYY-MM-DD into UTC noon Date to avoid any DST/timezone off-by-one shifts.
 */
export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1, 12, 0, 0));
}

export function formatIsoDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDaysIso(iso: string, deltaDays: number): string {
  const d = parseIsoDate(iso);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return formatIsoDate(d);
}

export function diffDaysInclusive(dateFrom: string, dateTo: string): number {
  const start = parseIsoDate(dateFrom).getTime();
  const end = parseIsoDate(dateTo).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return 1;
  const diff = Math.round((end - start) / (1000 * 60 * 60 * 24));
  return Math.max(1, Math.abs(diff) + 1);
}

export function normalizeDateOrder(
  dateFrom: string,
  dateTo: string
): { dateFrom: string; dateTo: string } {
  if (!dateFrom && !dateTo) {
    const today = getTodayLimaIso();
    return { dateFrom: today, dateTo: today };
  }
  if (!dateFrom) return { dateFrom: dateTo, dateTo };
  if (!dateTo) return { dateFrom, dateTo: dateFrom };
  return dateFrom <= dateTo
    ? { dateFrom, dateTo }
    : { dateFrom: dateTo, dateTo: dateFrom };
}

export interface DatePresetConfig {
  key: Exclude<DateRangePreset, "custom">;
  label: string;
  shortLabel: string;
  resolve: (todayIso: string) => { dateFrom: string; dateTo: string };
}

export const DATE_PRESETS: DatePresetConfig[] = [
  {
    key: "hoy",
    label: "Hoy (-05)",
    shortLabel: "Hoy",
    resolve: (today) => ({ dateFrom: today, dateTo: today }),
  },
  {
    key: "ayer",
    label: "Ayer (-05)",
    shortLabel: "Ayer",
    resolve: (today) => {
      const y = addDaysIso(today, -1);
      return { dateFrom: y, dateTo: y };
    },
  },
  {
    key: "ultimos_7d",
    label: "Últimos 7 días",
    shortLabel: "Últimos 7d",
    resolve: (today) => ({ dateFrom: addDaysIso(today, -6), dateTo: today }),
  },
  {
    key: "esta_semana",
    label: "Esta semana (Lun – Dom)",
    shortLabel: "Esta semana",
    resolve: (today) => {
      const d = parseIsoDate(today);
      const dayOfWeek = d.getUTCDay(); // 0=Sun, 1=Mon..6=Sat
      const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      const monday = addDaysIso(today, mondayOffset);
      const sunday = addDaysIso(monday, 6);
      return { dateFrom: monday, dateTo: sunday };
    },
  },
  {
    key: "semana_pasada",
    label: "Semana pasada",
    shortLabel: "Sem. pasada",
    resolve: (today) => {
      const d = parseIsoDate(today);
      const dayOfWeek = d.getUTCDay();
      const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      const prevMonday = addDaysIso(today, mondayOffset - 7);
      const prevSunday = addDaysIso(prevMonday, 6);
      return { dateFrom: prevMonday, dateTo: prevSunday };
    },
  },
  {
    key: "ultimos_30d",
    label: "Últimos 30 días",
    shortLabel: "Últimos 30d",
    resolve: (today) => ({ dateFrom: addDaysIso(today, -29), dateTo: today }),
  },
  {
    key: "este_mes",
    label: "Este mes (Mes actual)",
    shortLabel: "Este mes",
    resolve: (today) => {
      const d = parseIsoDate(today);
      const firstDay = new Date(
        Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1, 12, 0, 0)
      );
      return { dateFrom: formatIsoDate(firstDay), dateTo: today };
    },
  },
  {
    key: "mes_pasado",
    label: "Mes pasado",
    shortLabel: "Mes pasado",
    resolve: (today) => {
      const d = parseIsoDate(today);
      const firstPrev = new Date(
        Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1, 12, 0, 0)
      );
      const lastPrev = new Date(
        Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 0, 12, 0, 0)
      );
      return {
        dateFrom: formatIsoDate(firstPrev),
        dateTo: formatIsoDate(lastPrev),
      };
    },
  },
  {
    key: "convocatoria",
    label: "Convocatoria Vigente",
    shortLabel: "Convocatoria",
    resolve: (today) => ({
      dateFrom:
        CONVOCATORIA_START_ISO <= today
          ? CONVOCATORIA_START_ISO
          : addDaysIso(today, -69),
      dateTo: today,
    }),
  },
];

export function resolvePresetRange(
  preset: Exclude<DateRangePreset, "custom">,
  todayIso: string = getTodayLimaIso()
): { dateFrom: string; dateTo: string } {
  const found = DATE_PRESETS.find((p) => p.key === preset);
  return found ? found.resolve(todayIso) : { dateFrom: todayIso, dateTo: todayIso };
}

export function formatShortHumanDate(iso: string, includeYear = true): string {
  const d = parseIsoDate(iso);
  const day = String(d.getUTCDate()).padStart(2, "0");
  const mon = MONTHS_ES_SHORT[d.getUTCMonth()] ?? "";
  const year = d.getUTCFullYear();
  return includeYear ? `${day} ${mon} ${year}` : `${day} ${mon}`;
}

export function formatDateRangePillLabel(
  preset: DateRangePreset,
  dateFrom: string,
  dateTo: string
): string {
  const normalized = normalizeDateOrder(dateFrom, dateTo);
  const sameDay = normalized.dateFrom === normalized.dateTo;
  const fromDate = parseIsoDate(normalized.dateFrom);
  const toDate = parseIsoDate(normalized.dateTo);
  const sameYear = fromDate.getUTCFullYear() === toDate.getUTCFullYear();

  const rangeText = sameDay
    ? formatShortHumanDate(normalized.dateFrom, true)
    : `${formatShortHumanDate(normalized.dateFrom, !sameYear)} – ${formatShortHumanDate(
        normalized.dateTo,
        true
      )}`;

  if (preset === "custom") {
    return rangeText;
  }

  const presetMeta = DATE_PRESETS.find((p) => p.key === preset);
  const prefix = presetMeta?.shortLabel ?? "";
  return prefix ? `${prefix} · ${rangeText}` : rangeText;
}

export function formatMonthYearEs(year: number, monthIndex: number): string {
  return `${MONTHS_ES_LONG[monthIndex]} ${year}`;
}

export interface CalendarCell {
  iso: string;
  day: number;
  inCurrentMonth: boolean;
}

/**
 * Generates a 42-cell (6 weeks x 7 days, Mon-Sun) calendar matrix for a given year/month.
 */
export function buildMonthCalendarGrid(
  year: number,
  monthIndex: number
): CalendarCell[] {
  const firstOfMonth = new Date(Date.UTC(year, monthIndex, 1, 12, 0, 0));
  const firstDow = firstOfMonth.getUTCDay(); // 0=Sun..6=Sat
  const leadingOffset = firstDow === 0 ? 6 : firstDow - 1; // Monday = 0
  const gridStart = new Date(firstOfMonth);
  gridStart.setUTCDate(1 - leadingOffset);

  const cells: CalendarCell[] = [];
  for (let i = 0; i < 42; i++) {
    const cellDate = new Date(gridStart);
    cellDate.setUTCDate(gridStart.getUTCDate() + i);
    cells.push({
      iso: formatIsoDate(cellDate),
      day: cellDate.getUTCDate(),
      inCurrentMonth: cellDate.getUTCMonth() === monthIndex,
    });
  }
  return cells;
}
