// ============================================================================
// Supabase Generated-Style Database Types for UPeU Conecta CRM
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
  created_at: string;
  updated_at: string;
  funnel_code: string;
  stage_code: string;
  stage_order: number;
  origin_type: "pauta" | "organico";
  channel_name: string;
  first_touch_channel: string;
  closing_channel: string | null;
  campus_code: "lima" | "juliaca" | "tarapoto";
  faculty_code: "fia" | "fcs" | "fce" | "facihed";
  career_code: string;
  advisor_id: string | null;
  noa_profiled: boolean;
  noa_temperature: "caliente" | "tibio" | "frio" | null;
  first_response_minutes: number | null;
  shift_bucket: "manana" | "tarde" | "noche";
  is_bidirectional: boolean;
  is_enrolled: boolean;
  is_admitted: boolean;
  exit_status: "activo" | "proxima_convocatoria" | "descartado";
  discard_reason: string | null;
  days_in_stage: number;
  campaign_id: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
};

export type CrmAdvisorRow = {
  id: string;
  code: string;
  full_name: string;
  initials: string;
  unit_label: string;
  campus_code: "lima" | "juliaca" | "tarapoto";
  active_leads: number;
  max_leads: number;
  avg_first_response_min: number;
  cadence_compliance_pct: number;
  conversion_pct: number;
  is_active: boolean;
};

export type CrmCampaignRow = {
  id: string;
  name: string;
  origin_type: "pauta" | "organico";
  funnel_code: string;
  campus_code: string | null;
  investment_soles: number;
  leads_count: number;
  enrolled_count: number;
  estimated_revenue_soles: number;
  is_active: boolean;
};

export type CrmCampusGoalRow = {
  id: string;
  convocatoria_code: string;
  campus_code: "lima" | "juliaca" | "tarapoto";
  campus_name: string;
  enrolled_target: number;
  closing_date: string;
};

export type Database = {
  public: {
    Tables: {
      crm_leads: {
        Row: CrmLeadRow;
        Insert: Omit<CrmLeadRow, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<CrmLeadRow, "id" | "created_at" | "updated_at">>;
        Relationships: [];
      };
      crm_advisors: {
        Row: CrmAdvisorRow;
        Insert: Omit<CrmAdvisorRow, "id">;
        Update: Partial<Omit<CrmAdvisorRow, "id">>;
        Relationships: [];
      };
      crm_campaigns: {
        Row: CrmCampaignRow;
        Insert: Omit<CrmCampaignRow, "id">;
        Update: Partial<Omit<CrmCampaignRow, "id">>;
        Relationships: [];
      };
      crm_campus_goals: {
        Row: CrmCampusGoalRow;
        Insert: Omit<CrmCampusGoalRow, "id">;
        Update: Partial<Omit<CrmCampusGoalRow, "id">>;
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
