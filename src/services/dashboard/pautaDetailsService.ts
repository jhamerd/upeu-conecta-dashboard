import { getSupabaseClient } from "@/lib/supabase/client";
import type {
  DailyCampaignCount,
  DailyLeadBreakdownRow,
  DashboardFilters,
  PautaCampaignDetailRow,
  PautaDetailsData,
  PautaLeadDetailRow,
  PautaModalityRow,
  PautaSchoolBreakdownRow,
  PautaSearchTermRow,
} from "@/types/dashboard";

interface ProjectedLeadRow {
  id: string;
  conecta_lead_id: string;
  created_at: string;
  funnel_code: string;
  funnel_name: string | null;
  stage_code: string;
  stage_name: string | null;
  stage_order: number;
  campus_code: string | null;
  faculty_code: string | null;
  career_code: string | null;
  modality: string | null;
  origin_type: string;
  channel_name: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
  utm_term: string | null;
  advisor_email: string | null;
  is_bidirectional: boolean;
  is_enrolled: boolean;
  exit_status: string;
  full_name: string | null;
  phone: string | null;
  school_label: string | null;
  assigned_to_name: string | null;
  source_tag: string | null;
  source_file: string | null;
  opportunities_raw: string | null;
}

const PROJECTED_COLUMNS = [
  "id",
  "conecta_lead_id",
  "created_at",
  "funnel_code",
  "funnel_name",
  "stage_code",
  "stage_name",
  "stage_order",
  "campus_code",
  "faculty_code",
  "career_code",
  "modality",
  "origin_type",
  "channel_name",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "advisor_email",
  "is_bidirectional",
  "is_enrolled",
  "exit_status",
  "full_name:raw_payload->>full_name",
  "phone:raw_payload->>phone",
  "school_label:raw_payload->>school_label",
  "assigned_to_name:raw_payload->>assigned_to_name",
  "source_tag:raw_payload->>source_tag",
  "source_file:raw_payload->>source_file",
  "opportunities_raw:raw_payload->>opportunities_raw",
].join(",");

// Short-lived in-memory cache per date window to eliminate redundant multi-page scans
// when toggling Origin, Campaign, Campus, Faculty, Career, or Advisor pills.
const CACHE_TTL_MS = 60_000;
let cachedWindowKey: string | null = null;
let cachedAtMs = 0;
let cachedRows: ProjectedLeadRow[] = [];

export function invalidatePautaDetailsCache(): void {
  cachedWindowKey = null;
  cachedAtMs = 0;
  cachedRows = [];
}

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
const WEEKDAYS_ES_SHORT = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

function toLimaDateKey(isoStr: string): string {
  const dt = new Date(isoStr);
  if (Number.isNaN(dt.getTime())) return isoStr.slice(0, 10);
  // Shift to UTC-5 (America/Lima has no DST)
  const limaMs = dt.getTime() - 5 * 60 * 60 * 1000;
  const limaDt = new Date(limaMs);
  const y = limaDt.getUTCFullYear();
  const m = String(limaDt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(limaDt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatLimaDateParts(dateIso: string): {
  dateLabel: string;
  weekdayLabel: string;
} {
  const [yStr, mStr, dStr] = dateIso.split("-");
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return {
    dateLabel: `${String(d).padStart(2, "0")} ${MONTHS_ES_SHORT[(m - 1) % 12] ?? ""}`,
    weekdayLabel: WEEKDAYS_ES_SHORT[dt.getUTCDay()] ?? "",
  };
}

function inferCampaignType(
  platform: "Meta Ads" | "Google Ads" | "TikTok Ads" | "Otro",
  funnelCode: string
): "Meta Pregrado" | "Meta EAD" | "Google Search" | "Otro" {
  if (platform === "Google Ads") return "Google Search";
  if (platform === "Meta Ads") {
    return funnelCode === "ead" ? "Meta EAD" : "Meta Pregrado";
  }
  return "Otro";
}

function formatCampusLabel(code: string | null): string {
  if (!code) return "EAD / Nacional";
  const c = code.toLowerCase();
  if (c === "lima") return "Lima (Ñaña)";
  if (c === "juliaca") return "Juliaca";
  if (c === "tarapoto") return "Tarapoto";
  return code;
}

function inferPlatform(
  utmSource: string | null,
  channelName: string | null
): "Meta Ads" | "Google Ads" | "TikTok Ads" | "Otro" {
  const txt = `${utmSource ?? ""} ${channelName ?? ""}`.toLowerCase();
  if (txt.includes("google")) return "Google Ads";
  if (txt.includes("tiktok")) return "TikTok Ads";
  if (txt.includes("facebook") || txt.includes("meta") || txt.includes("ig")) {
    return "Meta Ads";
  }
  return "Otro";
}

function matchesOriginFilter(
  lead: ProjectedLeadRow,
  origin: DashboardFilters["origin"]
): boolean {
  if (origin === "all") return true;
  if (origin === "pauta") return lead.origin_type === "pauta";
  if (origin === "organico") return lead.origin_type !== "pauta";
  const src = (lead.utm_source ?? "").toLowerCase();
  const ch = (lead.channel_name ?? "").toLowerCase();
  if (origin === "pauta_meta") {
    return (
      src.includes("facebook") ||
      src.includes("meta") ||
      src.includes("fb") ||
      src.includes("ig") ||
      ch.includes("meta")
    );
  }
  if (origin === "pauta_google") {
    return src.includes("google") || ch.includes("google");
  }
  if (origin === "pauta_tiktok") {
    return src.includes("tiktok") || ch.includes("tiktok");
  }
  if (origin === "organico_web_wa") return ch.includes("web") || ch.includes("whatsapp");
  if (origin === "organico_eventos_qr") return ch.includes("evento") || ch.includes("qr");
  if (origin === "organico_rrss") return ch.includes("redes");
  if (origin === "organico_campo") return ch.includes("campo") || ch.includes("colegio");
  return true;
}

function slugifyAdvisor(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 48);
}

async function loadProjectedLeadsForWindow(
  dateFrom: string,
  dateTo: string
): Promise<ProjectedLeadRow[]> {
  const windowKey = `${dateFrom}|${dateTo}`;
  const now = Date.now();
  if (
    cachedWindowKey === windowKey &&
    cachedRows.length > 0 &&
    now - cachedAtMs < CACHE_TTL_MS
  ) {
    return cachedRows;
  }

  const client = getSupabaseClient();
  if (!client) return [];

  const fromIso = `${dateFrom}T00:00:00-05:00`;
  const toIso = `${dateTo}T23:59:59-05:00`;

  const allRows: ProjectedLeadRow[] = [];
  const pageSize = 1000;
  const maxPages = 5;

  // Fetch pages sequentially (lightweight projected columns ~100KB/page) to avoid
  // saturating Supabase Postgres connection pool or triggering 57014 timeouts.
  for (let page = 0; page < maxPages; page++) {
    const { data, error } = await client
      .from("crm_leads")
      .select(PROJECTED_COLUMNS)
      .gte("created_at", fromIso)
      .lte("created_at", toIso)
      .order("created_at", { ascending: false })
      .range(page * pageSize, (page + 1) * pageSize - 1);

    if (error) {
      console.error("Error al consultar detalles de pauta en crm_leads:", error);
      break;
    }

    const chunk = (data ?? []) as unknown as ProjectedLeadRow[];
    allRows.push(...chunk);
    if (chunk.length < pageSize) break;
  }

  cachedWindowKey = windowKey;
  cachedAtMs = Date.now();
  cachedRows = allRows;
  return allRows;
}

/**
 * Aggregates real lead-level, campaign-level, school, modality, and Google Search keyword
 * details from projected Supabase `public.crm_leads` rows using exact active filters.
 */
export async function fetchPautaDetails(
  filters: DashboardFilters
): Promise<PautaDetailsData> {
  const windowRows = await loadProjectedLeadsForWindow(
    filters.dateFrom,
    filters.dateTo
  );

  const selectedCampaignSet = new Set(filters.campaigns);
  const advisorCodeLower = filters.advisor.toLowerCase();

  const rows = windowRows.filter((r) => {
    if (filters.funnel !== "all" && r.funnel_code !== filters.funnel) return false;
    if (!matchesOriginFilter(r, filters.origin)) return false;
    if (
      selectedCampaignSet.size > 0 &&
      (!r.utm_campaign || !selectedCampaignSet.has(r.utm_campaign))
    ) {
      return false;
    }
    if (
      filters.campus !== "all" &&
      (r.campus_code ?? "").toLowerCase() !== filters.campus.toLowerCase()
    ) {
      return false;
    }
    if (
      filters.faculty !== "all" &&
      (r.faculty_code ?? "").toLowerCase() !== filters.faculty.toLowerCase()
    ) {
      return false;
    }
    if (
      filters.career !== "all" &&
      (r.career_code ?? "").toLowerCase() !== filters.career.toLowerCase()
    ) {
      return false;
    }
    if (filters.advisor !== "all") {
      const emailPrefix = (r.advisor_email ?? "").split("@")[0].replaceAll(".", "_").toLowerCase();
      const nameSlug = r.assigned_to_name ? slugifyAdvisor(r.assigned_to_name) : "";
      if (emailPrefix !== advisorCodeLower && nameSlug !== advisorCodeLower) {
        return false;
      }
    }
    return true;
  });

  const campMap = new Map<
    string,
    {
      utmCampaign: string;
      platform: "Meta Ads" | "Google Ads" | "TikTok Ads" | "Otro";
      funnelLabel: string;
      sourceTag: string;
      totalLeads: number;
      unmanaged: number;
      contacted: number;
      interested: number;
      enrolled: number;
      discarded: number;
    }
  >();

  const schoolMap = new Map<
    string,
    {
      careerCode: string;
      label: string;
      facultyCode: string | null;
      totalLeads: number;
      contacted: number;
      enrolled: number;
    }
  >();

  const modMap = new Map<string, number>();
  const termMap = new Map<
    string,
    { term: string; content: string | null; count: number; contacted: number }
  >();
  const dailyMap = new Map<
    string,
    {
      dateIso: string;
      total: number;
      pregrado: number;
      ead: number;
      metaPregrado: number;
      metaEad: number;
      googleSearch: number;
      otherChannel: number;
      campaignsMap: Map<string, DailyCampaignCount>;
    }
  >();
  const detailedLeads: PautaLeadDetailRow[] = [];

  for (const r of rows) {
    const utmKey = r.utm_campaign || "Sin campaña UTM";
    const platform = inferPlatform(r.utm_source, r.channel_name);
    const sourceTag = r.source_tag ?? r.funnel_name ?? r.funnel_code;
    const schoolLabel =
      r.school_label ||
      (r.career_code
        ? r.career_code.replaceAll("_", " ")
        : "Por definir (Search / Landing)");
    const advisorName = r.assigned_to_name || r.advisor_email || "Sin asignar";
    const fullName = r.full_name || r.conecta_lead_id;
    const phone = r.phone || "—";
    const opportunitiesRaw =
      r.opportunities_raw ||
      `${r.funnel_name ?? r.funnel_code} · ${r.stage_name ?? r.stage_code}`;

    let camp = campMap.get(utmKey);
    if (!camp) {
      camp = {
        utmCampaign: utmKey,
        platform,
        funnelLabel: r.funnel_name ?? r.funnel_code,
        sourceTag,
        totalLeads: 0,
        unmanaged: 0,
        contacted: 0,
        interested: 0,
        enrolled: 0,
        discarded: 0,
      };
      campMap.set(utmKey, camp);
    }
    camp.totalLeads += 1;
    if (r.exit_status === "descartado") camp.discarded += 1;
    else if (r.is_enrolled) camp.enrolled += 1;
    else if (r.stage_order >= 4) camp.interested += 1;
    else if (r.is_bidirectional || r.stage_order === 3) camp.contacted += 1;
    else camp.unmanaged += 1;

    const sKey = r.career_code || "por_definir";
    let sch = schoolMap.get(sKey);
    if (!sch) {
      sch = {
        careerCode: sKey,
        label: schoolLabel,
        facultyCode: r.faculty_code,
        totalLeads: 0,
        contacted: 0,
        enrolled: 0,
      };
      schoolMap.set(sKey, sch);
    }
    sch.totalLeads += 1;
    if (r.is_bidirectional) sch.contacted += 1;
    if (r.is_enrolled) sch.enrolled += 1;

    const modLabel = r.modality || "Presencial / Estándar";
    modMap.set(modLabel, (modMap.get(modLabel) ?? 0) + 1);

    if (r.utm_term) {
      const tKey = r.utm_term.toLowerCase();
      let tm = termMap.get(tKey);
      if (!tm) {
        tm = {
          term: r.utm_term,
          content: r.utm_content,
          count: 0,
          contacted: 0,
        };
        termMap.set(tKey, tm);
      }
      tm.count += 1;
      if (r.is_bidirectional) tm.contacted += 1;
    }

    // Daily breakdown in America/Lima (-05)
    const dayKey = toLimaDateKey(r.created_at);
    let dayBucket = dailyMap.get(dayKey);
    if (!dayBucket) {
      dayBucket = {
        dateIso: dayKey,
        total: 0,
        pregrado: 0,
        ead: 0,
        metaPregrado: 0,
        metaEad: 0,
        googleSearch: 0,
        otherChannel: 0,
        campaignsMap: new Map(),
      };
      dailyMap.set(dayKey, dayBucket);
    }
    dayBucket.total += 1;
    if (r.funnel_code === "ead") {
      dayBucket.ead += 1;
    } else {
      dayBucket.pregrado += 1;
    }

    const campType = inferCampaignType(platform, r.funnel_code);
    if (campType === "Google Search") dayBucket.googleSearch += 1;
    else if (campType === "Meta EAD") dayBucket.metaEad += 1;
    else if (campType === "Meta Pregrado") dayBucket.metaPregrado += 1;
    else dayBucket.otherChannel += 1;

    const dayCampKey = `${utmKey}|${r.funnel_code}|${platform}`;
    const existingDayCamp = dayBucket.campaignsMap.get(dayCampKey);
    if (existingDayCamp) {
      existingDayCamp.count += 1;
    } else {
      dayBucket.campaignsMap.set(dayCampKey, {
        utmCampaign: utmKey,
        platform,
        funnelCode: r.funnel_code,
        funnelLabel:
          r.funnel_code === "ead" ? "Admisión EAD" : "Pregrado Pauta Digital",
        campaignType: campType,
        count: 1,
      });
    }

    detailedLeads.push({
      id: r.id,
      conectaLeadId: r.conecta_lead_id,
      fullName,
      phone,
      schoolLabel,
      modality: r.modality,
      campusLabel: formatCampusLabel(r.campus_code),
      funnelName: r.funnel_name ?? r.funnel_code,
      stageName: r.stage_name ?? r.stage_code,
      stageOrder: r.stage_order,
      exitStatus: r.exit_status,
      opportunitiesRaw,
      advisorName,
      utmCampaign: r.utm_campaign,
      utmSource: r.utm_source,
      utmMedium: r.utm_medium,
      utmContent: r.utm_content,
      utmTerm: r.utm_term,
      sourceFile: r.source_file,
      createdAtIso: r.created_at,
    });
  }

  const campaigns: PautaCampaignDetailRow[] = Array.from(campMap.values())
    .map((c) => {
      const managed = c.contacted + c.interested + c.enrolled;
      return {
        ...c,
        contactabilityPct:
          c.totalLeads > 0 ? Math.round((managed / c.totalLeads) * 1000) / 10 : 0,
      };
    })
    .sort((a, b) => b.totalLeads - a.totalLeads);

  const schools: PautaSchoolBreakdownRow[] = Array.from(schoolMap.values())
    .map((s) => ({
      ...s,
      contactabilityPct:
        s.totalLeads > 0 ? Math.round((s.contacted / s.totalLeads) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.totalLeads - a.totalLeads);

  const totalForMod = Math.max(1, rows.length);
  const modalities: PautaModalityRow[] = Array.from(modMap.entries())
    .map(([modality, count]) => ({
      modality,
      count,
      pct: Math.round((count / totalForMod) * 1000) / 10,
    }))
    .sort((a, b) => b.count - a.count);

  const searchTerms: PautaSearchTermRow[] = Array.from(termMap.values()).sort(
    (a, b) => b.count - a.count
  );

  const dailyBreakdown: DailyLeadBreakdownRow[] = Array.from(dailyMap.values())
    .sort((a, b) => a.dateIso.localeCompare(b.dateIso))
    .map((d) => {
      const { dateLabel, weekdayLabel } = formatLimaDateParts(d.dateIso);
      return {
        dateIso: d.dateIso,
        dateLabel,
        weekdayLabel,
        total: d.total,
        pregrado: d.pregrado,
        ead: d.ead,
        metaPregrado: d.metaPregrado,
        metaEad: d.metaEad,
        googleSearch: d.googleSearch,
        otherChannel: d.otherChannel,
        campaigns: Array.from(d.campaignsMap.values()).sort(
          (a, b) => b.count - a.count
        ),
      };
    });

  return {
    totalMatchedLeads: rows.length,
    campaigns,
    schools,
    modalities,
    searchTerms,
    leads: detailedLeads,
    dailyBreakdown,
  };
}
