// ============================================================================
// Real Meta Ads Manager Metrics (USD) provided by UPeU Marketing
// Explicitly excludes: 2027_1_BRAND_AON and 2027_TacticasInteraccion
// Google Search (search_brand_aon_2027) spend is pending upload.
// ============================================================================

import type { CampusFilter, FunnelFilter } from "@/types/dashboard";

export interface RealMetaAdSpendRecord {
  utmCampaign: string;
  label: string;
  platform: "Meta Ads";
  funnel: FunnelFilter;
  campus: CampusFilter;
  spendUsd: number;
  cplMetaUsd: number;
  dailyBudgetUsd: number;
  impressions: number;
  reach: number;
  frequency: number;
  cpmUsd: number;
}

export const REAL_META_ADS_METRICS: RealMetaAdSpendRecord[] = [
  {
    utmCampaign: "2027_PERFORMANCE_TPP_GRAL",
    label: "Performance Tarapoto General 2027",
    platform: "Meta Ads",
    funnel: "pregrado_digital",
    campus: "tarapoto",
    spendUsd: 1144.55,
    cplMetaUsd: 6.69,
    dailyBudgetUsd: 20.0,
    impressions: 652439,
    reach: 72069,
    frequency: 9.05,
    cpmUsd: 1.75,
  },
  {
    utmCampaign: "2027_PERFORMANCE_JUL_GRAL",
    label: "Performance Juliaca General 2027",
    platform: "Meta Ads",
    funnel: "pregrado_digital",
    campus: "juliaca",
    spendUsd: 937.74,
    cplMetaUsd: 1.88,
    dailyBudgetUsd: 20.0,
    impressions: 816430,
    reach: 90884,
    frequency: 8.98,
    cpmUsd: 1.15,
  },
  {
    utmCampaign: "2027_1_CP_FIA",
    label: "Campaña Pregrado FIA Lima 2027-I",
    platform: "Meta Ads",
    funnel: "pregrado_digital",
    campus: "lima",
    spendUsd: 726.19,
    cplMetaUsd: 3.65,
    dailyBudgetUsd: 50.0,
    impressions: 295581,
    reach: 82790,
    frequency: 3.57,
    cpmUsd: 2.46,
  },
  {
    utmCampaign: "2027_1_CP_FCE",
    label: "Campaña Pregrado FCE Lima 2027-I",
    platform: "Meta Ads",
    funnel: "pregrado_digital",
    campus: "lima",
    spendUsd: 657.16,
    cplMetaUsd: 8.88,
    dailyBudgetUsd: 50.0,
    impressions: 255220,
    reach: 71561,
    frequency: 3.57,
    cpmUsd: 2.57,
  },
  {
    utmCampaign: "2027_1_CP_PRE",
    label: "Centro PRE UPeU 2027-I",
    platform: "Meta Ads",
    funnel: "pregrado_digital",
    campus: "all",
    spendUsd: 62.62,
    cplMetaUsd: 0.74,
    dailyBudgetUsd: 15.0,
    impressions: 45159,
    reach: 14979,
    frequency: 3.01,
    cpmUsd: 1.39,
  },
];

export const REAL_META_ADS_BY_UTM: Record<string, RealMetaAdSpendRecord> =
  Object.fromEntries(REAL_META_ADS_METRICS.map((m) => [m.utmCampaign, m]));
