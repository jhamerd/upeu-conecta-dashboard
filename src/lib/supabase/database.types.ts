// ============================================================================
// Supabase Production Database Types — UPeU Conecta CRM (Fase 2)
// ============================================================================

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type CrmLeadRow = {
  id: string;
  conecta_lead_id: string;
  created_at: string;
  updated_at: string;
  funnel_code: string;
  funnel_name: string | null;
  stage_code: string;
  stage_name: string | null;
  stage_order: number;
  stage_entered_at: string;
  days_in_stage: number;
  noa_profiled: boolean;
  noa_temperature: string | null;
  campus_code: string | null;
  faculty_code: string | null;
  career_code: string | null;
  modality: string | null;
  ai_summary: string | null;
  origin_type: string;
  channel_name: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
  utm_term: string | null;
  first_touch_channel: string | null;
  closing_channel: string | null;
  advisor_id: string | null;
  advisor_email: string | null;
  first_managed_at: string | null;
  first_response_minutes: number | null;
  shift_bucket: string | null;
  is_bidirectional: boolean;
  cadence_compliant: boolean;
  is_admitted: boolean;
  is_enrolled: boolean;
  exit_status: string;
  discard_reason: string | null;
  campaign_id: string | null;
  raw_payload: Json | null;
};

export type CrmLeadInsert = {
  id?: string;
  conecta_lead_id: string;
  created_at?: string;
  updated_at?: string;
  funnel_code?: string;
  funnel_name?: string | null;
  stage_code?: string;
  stage_name?: string | null;
  stage_order?: number;
  stage_entered_at?: string;
  days_in_stage?: number;
  noa_profiled?: boolean;
  noa_temperature?: string | null;
  campus_code?: string | null;
  faculty_code?: string | null;
  career_code?: string | null;
  modality?: string | null;
  ai_summary?: string | null;
  origin_type?: string;
  channel_name?: string | null;
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  utm_content?: string | null;
  utm_term?: string | null;
  first_touch_channel?: string | null;
  closing_channel?: string | null;
  advisor_id?: string | null;
  advisor_email?: string | null;
  first_managed_at?: string | null;
  first_response_minutes?: number | null;
  shift_bucket?: string | null;
  is_bidirectional?: boolean;
  cadence_compliant?: boolean;
  is_admitted?: boolean;
  is_enrolled?: boolean;
  exit_status?: string;
  discard_reason?: string | null;
  campaign_id?: string | null;
  raw_payload?: Json | null;
};

export type CrmLeadStageHistoryRow = {
  id: string;
  lead_id: string;
  conecta_lead_id: string;
  funnel_code: string | null;
  from_stage_code: string | null;
  to_stage_code: string;
  to_stage_name: string | null;
  days_in_previous_stage: number | null;
  changed_at: string;
};

export type CrmAdvisorRow = {
  id: string;
  code: string;
  email: string | null;
  full_name: string;
  initials: string;
  unit_label: string;
  campus_code: string;
  active_leads: number;
  max_leads: number;
  avg_first_response_min: number;
  cadence_compliance_pct: number;
  conversion_pct: number;
  is_active: boolean;
  updated_at: string;
};

export type CrmCampaignRow = {
  id: string;
  utm_campaign: string | null;
  name: string;
  platform: string | null;
  origin_type: string;
  funnel_code: string;
  campus_code: string | null;
  investment_soles: number;
  leads_count: number;
  enrolled_count: number;
  estimated_revenue_soles: number;
  is_active: boolean;
  created_at: string;
};

export type CrmCampusGoalRow = {
  id: string;
  convocatoria_code: string;
  campus_code: string;
  campus_name: string;
  enrolled_target: number;
  closing_date: string;
};

export type Database = {
  public: {
    Tables: {
      crm_leads: {
        Row: CrmLeadRow;
        Insert: CrmLeadInsert;
        Update: Partial<CrmLeadInsert>;
        Relationships: [];
      };
      crm_lead_stage_history: {
        Row: CrmLeadStageHistoryRow;
        Insert: Omit<CrmLeadStageHistoryRow, "id" | "changed_at"> & {
          id?: string;
          changed_at?: string;
        };
        Update: Partial<CrmLeadStageHistoryRow>;
        Relationships: [];
      };
      crm_advisors: {
        Row: CrmAdvisorRow;
        Insert: Omit<CrmAdvisorRow, "id" | "updated_at"> & {
          id?: string;
          updated_at?: string;
        };
        Update: Partial<CrmAdvisorRow>;
        Relationships: [];
      };
      crm_campaigns: {
        Row: CrmCampaignRow;
        Insert: Omit<CrmCampaignRow, "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<CrmCampaignRow>;
        Relationships: [];
      };
      crm_campus_goals: {
        Row: CrmCampusGoalRow;
        Insert: Omit<CrmCampusGoalRow, "id"> & { id?: string };
        Update: Partial<CrmCampusGoalRow>;
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      get_conecta_dashboard_snapshot: {
        Args: {
          p_date_preset: string;
          p_date_from: string;
          p_date_to: string;
          p_compare_previous: boolean;
          p_funnel: string;
          p_origin: string;
          p_utm_campaigns: string[];
          p_campus: string;
          p_faculty: string;
          p_career: string;
          p_advisor: string;
          p_rebalanced: boolean;
          p_shift_scenario: string;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
