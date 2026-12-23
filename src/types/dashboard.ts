// ============================================================================
// Domain Types — UPeU Conecta CRM Multi-Embudo Dashboard
// ============================================================================

export type DateRangePreset =
  | "hoy"
  | "ayer"
  | "ultimos_7d"
  | "esta_semana"
  | "semana_pasada"
  | "ultimos_30d"
  | "este_mes"
  | "mes_pasado"
  | "convocatoria"
  | "custom";

export type FunnelFilter =
  | "all"
  | "pregrado_digital"
  | "pregrado_lima"
  | "pregrado_juliaca"
  | "pregrado_tarapoto"
  | "ead"
  | "posgrado"
  | "cyber_posgrado"
  | "aniversario_33"
  | "eventos_pregrado"
  | "eventos_posgrado"
  | "traslado_convalidacion"
  | "segunda_especialidad"
  | "colegios_convenios"
  | "reactivacion_noa";

export type OriginFilter =
  | "all"
  | "pauta"
  | "pauta_meta"
  | "pauta_google"
  | "pauta_tiktok"
  | "organico"
  | "organico_web_wa"
  | "organico_eventos_qr"
  | "organico_rrss"
  | "organico_campo";

export type CampusFilter = "all" | "lima" | "juliaca" | "tarapoto";

export type FacultyFilter = "all" | "fia" | "fcs" | "fce" | "facihed" | "fat" | "epg";

export type CareerFilter = string;

export type AdvisorFilter = string;

export type AcademicTabKey = "campus" | "facultad" | "carrera";

export type ShiftScenarioKey = "actual" | "optimizado";

export type AdPlatform = "Meta Ads" | "Google Ads" | "TikTok Ads";

export interface UtmCampaignOption {
  utmCampaign: string;
  utmContent: string;
  label: string;
  platform: AdPlatform;
  originKey: "pauta_meta" | "pauta_google" | "pauta_tiktok";
  funnel: FunnelFilter;
  campus: CampusFilter;
  weight: number; // share of total pauta leads
  investmentSoles: number;
  cplSoles: number;
  cacSoles: number;
  enrolled: number;
  roas: number;
  keywords: string[];
}

export interface DashboardFilters {
  datePreset: DateRangePreset;
  dateFrom: string; // YYYY-MM-DD (UTC-5 / America/Lima)
  dateTo: string; // YYYY-MM-DD (UTC-5 / America/Lima)
  comparePrevious: boolean;
  funnel: FunnelFilter;
  origin: OriginFilter;
  campaigns: string[]; // Selected utm_campaign codes (multi-select)
  campus: CampusFilter;
  faculty: FacultyFilter;
  career: CareerFilter;
  advisor: AdvisorFilter;
}

export interface FilterOption<T extends string = string> {
  value: T;
  label: string;
  subtitle?: string;
  group?: string;
  badge?: string;
  faculty?: FacultyFilter;
  campuses?: CampusFilter[];
  funnels?: FunnelFilter[];
  originGroup?: "pauta" | "organico";
}

export interface SparklinePoint {
  label: string;
  value: number;
}

export interface KpiSummary {
  totalLeads: number;
  totalLeadsDelta: string;
  pautaSharePct: number;
  organicoSharePct: number;
  leadsSparkline: SparklinePoint[];

  noaProfiledPct: number;
  noaProfiledDelta: string;
  noaHotPct: number;
  noaWarmPct: number;
  noaColdPct: number;
  noaSparkline: SparklinePoint[];

  criticalQueueCount: number;
  criticalOver15mCount: number;
  criticalSparkline: SparklinePoint[];

  contactabilityPct: number;
  contactabilityDelta: string;
  bidirectionalLeads: number;
  contactabilitySparkline: SparklinePoint[];

  finalConversionPct: number;
  finalConversionDelta: string;
  enrolledCount: number;
  admittedCount: number;
  conversionSparkline: SparklinePoint[];

  teamSaturationPct: number;
  teamStatusLabel: string;
  saturatedAdvisorsCount: number;
}

export interface CampusGoalItem {
  id: Exclude<CampusFilter, "all">;
  name: string;
  current: number;
  target: number;
  pct: number;
  tone: "emerald" | "navy" | "amber";
}

export interface GoalProgressSummary {
  daysRemaining: number;
  globalCurrent: number;
  globalTarget: number;
  globalPct: number;
  campuses: CampusGoalItem[];
}

export interface StrategicInsight {
  id: string;
  category: string;
  icon: string;
  tone: "amber" | "emerald" | "coral";
  textParts: { text: string; bold?: boolean }[];
}

export interface WeeklyEvolutionPoint {
  week: string;
  leads: number;
  enrolled: number;
  enrolledScaled: number; // x10 visual scale like Stitch design
}

export interface DiscardReasonItem {
  id: string;
  rank: number;
  label: string;
  pct: number;
  count: number;
  barWidthPct: number;
  tone: "coral" | "coral-soft" | "amber" | "indigo" | "slate";
}

export interface FunnelStage {
  id: string;
  name: string;
  count: number;
  pct: string;
  pctNumeric: number;
  days: string;
  color: string;
  stepConversionPct?: number;
}

export interface FunnelDataView {
  key: FunnelFilter;
  badge: string;
  desc: string;
  nextConv: number;
  discarded: number;
  stages: FunnelStage[];
}

export interface ChannelBreakdownItem {
  id: string;
  name: string;
  origin: "pauta" | "organico";
  subchannelKey: OriginFilter;
  leads: number;
  conversionPct: number;
  barWidthPct: number;
  color: string;
  textTone: "emerald" | "navy" | "noa" | "amber";
}

export interface ChannelAttributionData {
  totalLeads: number;
  pautaLeads: number;
  pautaSharePct: number;
  pautaConversionPct: number;
  organicoLeads: number;
  organicoSharePct: number;
  organicoConversionPct: number;
  channels: ChannelBreakdownItem[];
}

export interface ShiftResponseBar {
  id: "manana" | "tarde" | "noche";
  label: string;
  hours: string;
  minutes: number;
  targetMinutes: number;
  color: string;
  textColor: string;
}

export interface AdvisorPerformanceItem {
  id: Exclude<AdvisorFilter, "all">;
  initials: string;
  avatarCls: string;
  name: string;
  unit: string;
  campus: Exclude<CampusFilter, "all">;
  funnels: FunnelFilter[];
  activeLeads: number;
  maxLeads: number;
  firstRespMin: number;
  cadencePct: number;
  conversionPct: number;
  status: "optima" | "saturado" | "disponible";
}

export interface AcademicExplorerItem {
  id: string;
  title: string;
  pauta: number;
  organico: number;
  conversionPct: number;
  enrolled: number;
}

export interface CampaignRoiItem {
  id: string;
  name: string;
  origin: "pauta" | "organico";
  funnel: FunnelFilter;
  investmentSoles: number;
  cplSoles: number;
  cacSoles: number;
  enrolled: number;
  roas: number;
  tone: "emerald" | "noa" | "amber";
}

export interface AttributionComparisonItem {
  id: string;
  channel: string;
  firstTouchPct: number;
  closingPct: number;
  closingColor: "emerald" | "noa";
}

export interface RoiAndAttributionData {
  globalRoas: number;
  estimatedReturnSoles: number;
  totalInvestmentSoles: number;
  investmentMixLabel: string;
  avgCacSoles: number;
  cacDeltaLabel: string;
  topRoasNote: string;
  aiAssistedPct: number;
  campaigns: CampaignRoiItem[];
  touchpointComparison: AttributionComparisonItem[];
}

export interface ShiftStaffingCard {
  id: string;
  name: string;
  advisorsAssigned: number;
  advisorsRequired: number;
  status: string;
  pillTone: "emerald" | "amber" | "coral";
  barTone: "emerald" | "amber" | "coral";
  utilizationPct: number;
  avgRespMin: number;
}

export interface CapacityControlData {
  avgLoadPerAdvisor: number;
  healthyRangeLabel: string;
  slaCompliancePct: number;
  slaMetaLabel: string;
  cadenceCompliancePct: number;
  cadenceDeltaLabel: string;
  nightShiftGapLabel: string;
  nightShiftGapSub: string;
  nightShiftGapTone: "coral" | "emerald";
  saturatedCount: number;
  atRiskLeadsCount: number;
  poolCapacityPct: number;
  advisors: AdvisorPerformanceItem[];
  activeAdvisorsToday: number;
  shifts: ShiftStaffingCard[];
  aiRecommendation: {
    projectedLift: string;
    detailBefore: string;
    projectedSla: string;
  };
}

export interface PautaCampaignDetailRow {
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
  contactabilityPct: number;
}

export interface PautaSchoolBreakdownRow {
  careerCode: string;
  label: string;
  facultyCode: string | null;
  totalLeads: number;
  contacted: number;
  enrolled: number;
  contactabilityPct: number;
}

export interface PautaModalityRow {
  modality: string;
  count: number;
  pct: number;
}

export interface PautaSearchTermRow {
  term: string;
  content: string | null;
  count: number;
  contacted: number;
}

export interface PautaLeadDetailRow {
  id: string;
  conectaLeadId: string;
  fullName: string;
  phone: string;
  schoolLabel: string;
  modality: string | null;
  campusLabel: string;
  funnelName: string;
  stageName: string;
  stageOrder: number;
  exitStatus: string;
  opportunitiesRaw: string;
  advisorName: string;
  utmCampaign: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmContent: string | null;
  utmTerm: string | null;
  sourceFile: string | null;
  createdAtIso: string;
}

export interface DailyCampaignCount {
  utmCampaign: string;
  platform: "Meta Ads" | "Google Ads" | "TikTok Ads" | "Otro";
  funnelCode: string;
  funnelLabel: string;
  campaignType: "Meta Pregrado" | "Meta EAD" | "Google Search" | "Otro";
  count: number;
}

export interface DailyLeadBreakdownRow {
  dateIso: string; // YYYY-MM-DD in America/Lima (-05)
  dateLabel: string; // e.g. "23 Dic"
  weekdayLabel: string; // e.g. "Mié"
  total: number;
  pregrado: number;
  ead: number;
  metaPregrado: number;
  metaEad: number;
  googleSearch: number;
  otherChannel: number;
  campaigns: DailyCampaignCount[];
}

export interface PautaDetailsData {
  totalMatchedLeads: number;
  campaigns: PautaCampaignDetailRow[];
  schools: PautaSchoolBreakdownRow[];
  modalities: PautaModalityRow[];
  searchTerms: PautaSearchTermRow[];
  leads: PautaLeadDetailRow[];
  dailyBreakdown: DailyLeadBreakdownRow[];
}

export interface DashboardSnapshot {
  source: "supabase" | "mock";
  lastUpdatedIso: string;
  selectedDaysCount: number;
  evolutionTitle: string;
  evolutionSubtitle: string;
  filters: DashboardFilters;
  kpis: KpiSummary;
  goalProgress: GoalProgressSummary;
  insights: StrategicInsight[];
  weeklyEvolution: WeeklyEvolutionPoint[];
  discardReasons: {
    totalDiscards: number;
    items: DiscardReasonItem[];
  };
  funnel: FunnelDataView;
  channelAttribution: ChannelAttributionData;
  shiftResponse: {
    targetMinutes: number;
    bars: ShiftResponseBar[];
    leftFooterNote: string;
    rightFooterAlert: string;
  };
  advisorRanking: AdvisorPerformanceItem[];
  academicExplorer: Record<AcademicTabKey, AcademicExplorerItem[]>;
  roiAndAttribution: RoiAndAttributionData;
  capacityControl: CapacityControlData;
}
