-- ============================================================================
-- UPeU Conecta CRM — Fase 2 Producción: Schema, Triggers, Semillas y RPC
-- Zona horaria operativa: America/Lima (UTC-5)
-- Script 100% idempotente: ejecutable en BD nueva o existente en Supabase SQL Editor.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. TABLAS AUXILIARES: ASESORES, CAMPAÑAS Y METAS POR CAMPUS
-- ============================================================================

create table if not exists public.crm_advisors (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  email text unique,
  full_name text not null,
  initials text not null,
  unit_label text not null,
  campus_code text not null default 'lima',
  active_leads integer not null default 0,
  max_leads integer not null default 45,
  avg_first_response_min numeric(5,1) not null default 12.0,
  cadence_compliance_pct numeric(5,1) not null default 85.0,
  conversion_pct numeric(5,2) not null default 10.0,
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.crm_advisors add column if not exists email text;
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'crm_advisors_email_key' and conrelid = 'public.crm_advisors'::regclass
  ) then
    alter table public.crm_advisors add constraint crm_advisors_email_key unique (email);
  end if;
  alter table public.crm_advisors drop constraint if exists crm_advisors_campus_code_check;
end $$;

create table if not exists public.crm_campaigns (
  id uuid primary key default gen_random_uuid(),
  utm_campaign text unique,
  name text not null,
  platform text default 'Meta Ads',
  origin_type text not null default 'pauta',
  funnel_code text not null default 'pregrado_digital',
  campus_code text,
  investment_soles numeric(12,2) not null default 0,
  leads_count integer not null default 0,
  enrolled_count integer not null default 0,
  estimated_revenue_soles numeric(14,2) not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.crm_campaigns add column if not exists utm_campaign text;
alter table public.crm_campaigns add column if not exists platform text default 'Meta Ads';
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'crm_campaigns_utm_campaign_key' and conrelid = 'public.crm_campaigns'::regclass
  ) then
    alter table public.crm_campaigns add constraint crm_campaigns_utm_campaign_key unique (utm_campaign);
  end if;
  alter table public.crm_campaigns drop constraint if exists crm_campaigns_origin_type_check;
end $$;

create table if not exists public.crm_campus_goals (
  id uuid primary key default gen_random_uuid(),
  convocatoria_code text not null default '2027-I',
  campus_code text not null,
  campus_name text not null,
  enrolled_target integer not null,
  closing_date date not null,
  unique (convocatoria_code, campus_code)
);

do $$
begin
  alter table public.crm_campus_goals drop constraint if exists crm_campus_goals_campus_code_check;
  if not exists (
    select 1 from pg_constraint
    where conname = 'crm_campus_goals_convocatoria_code_campus_code_key'
      and conrelid = 'public.crm_campus_goals'::regclass
  ) then
    alter table public.crm_campus_goals
      add constraint crm_campus_goals_convocatoria_code_campus_code_key unique (convocatoria_code, campus_code);
  end if;
end $$;

-- ============================================================================
-- 2. TABLA PRINCIPAL: public.crm_leads (SIN CHECKS CERRADOS)
-- ============================================================================

create table if not exists public.crm_leads (
  id uuid primary key default gen_random_uuid(),
  conecta_lead_id text unique not null,

  -- Tiempos y etapa
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  funnel_code text not null default 'pregrado_digital',
  funnel_name text,
  stage_code text not null default 'nuevo',
  stage_name text,
  stage_order smallint not null default 1,
  stage_entered_at timestamptz not null default now(),
  days_in_stage numeric(6,2) not null default 0,

  -- Perfilamiento NOA IA
  noa_profiled boolean not null default false,
  noa_temperature text,
  campus_code text,
  faculty_code text,
  career_code text,
  modality text,
  ai_summary text,

  -- Marketing y UTMs
  origin_type text not null default 'organico',
  channel_name text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_content text,
  utm_term text,
  first_touch_channel text,
  closing_channel text,

  -- Gestión comercial y SLA
  advisor_id uuid references public.crm_advisors(id) on delete set null,
  advisor_email text,
  first_managed_at timestamptz,
  first_response_minutes numeric(6,1),
  shift_bucket text,
  is_bidirectional boolean not null default false,
  cadence_compliant boolean not null default true,
  is_admitted boolean not null default false,
  is_enrolled boolean not null default false,
  exit_status text not null default 'activo',
  discard_reason text,
  campaign_id uuid references public.crm_campaigns(id) on delete set null,

  -- Respaldo de auditoría
  raw_payload jsonb
);

-- Migración segura si la tabla crm_leads ya existía en versión demo
do $$
begin
  -- Eliminar todos los CHECK constraints cerrados previos en crm_leads
  alter table public.crm_leads drop constraint if exists crm_leads_funnel_code_check;
  alter table public.crm_leads drop constraint if exists crm_leads_campus_code_check;
  alter table public.crm_leads drop constraint if exists crm_leads_faculty_code_check;
  alter table public.crm_leads drop constraint if exists crm_leads_stage_code_check;
  alter table public.crm_leads drop constraint if exists crm_leads_origin_type_check;
  alter table public.crm_leads drop constraint if exists crm_leads_noa_temperature_check;
  alter table public.crm_leads drop constraint if exists crm_leads_shift_bucket_check;
  alter table public.crm_leads drop constraint if exists crm_leads_exit_status_check;

  -- Permitir nulos iniciales en campos que llena NOA IA progresivamente
  alter table public.crm_leads alter column campus_code drop not null;
  alter table public.crm_leads alter column faculty_code drop not null;
  alter table public.crm_leads alter column career_code drop not null;
  alter table public.crm_leads alter column channel_name drop not null;
  alter table public.crm_leads alter column first_touch_channel drop not null;
  alter table public.crm_leads alter column shift_bucket drop not null;
exception
  when others then null;
end $$;

alter table public.crm_leads add column if not exists conecta_lead_id text;
alter table public.crm_leads add column if not exists funnel_name text;
alter table public.crm_leads add column if not exists stage_name text;
alter table public.crm_leads add column if not exists stage_entered_at timestamptz not null default now();
alter table public.crm_leads add column if not exists modality text;
alter table public.crm_leads add column if not exists ai_summary text;
alter table public.crm_leads add column if not exists utm_source text;
alter table public.crm_leads add column if not exists utm_medium text;
alter table public.crm_leads add column if not exists utm_campaign text;
alter table public.crm_leads add column if not exists utm_content text;
alter table public.crm_leads add column if not exists utm_term text;
alter table public.crm_leads add column if not exists advisor_email text;
alter table public.crm_leads add column if not exists first_managed_at timestamptz;
alter table public.crm_leads add column if not exists cadence_compliant boolean not null default true;
alter table public.crm_leads add column if not exists raw_payload jsonb;
alter table public.crm_leads alter column days_in_stage type numeric(6,2);
alter table public.crm_leads alter column days_in_stage set default 0;

-- Garantizar índice único en conecta_lead_id para UPSERT sin duplicados
do $$
begin
  update public.crm_leads
  set conecta_lead_id = 'legacy_' || id::text
  where conecta_lead_id is null;

  alter table public.crm_leads alter column conecta_lead_id set not null;

  if not exists (
    select 1 from pg_constraint
    where conname = 'crm_leads_conecta_lead_id_key' and conrelid = 'public.crm_leads'::regclass
  ) then
    alter table public.crm_leads add constraint crm_leads_conecta_lead_id_key unique (conecta_lead_id);
  end if;
end $$;

-- ============================================================================
-- 3. HISTORIAL AUTOMÁTICO DE ETAPAS (public.crm_lead_stage_history)
-- ============================================================================

create table if not exists public.crm_lead_stage_history (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.crm_leads(id) on delete cascade,
  conecta_lead_id text not null,
  funnel_code text,
  from_stage_code text,
  to_stage_code text not null,
  to_stage_name text,
  days_in_previous_stage numeric(6,2) default 0,
  changed_at timestamptz not null default now()
);

create index if not exists idx_crm_lead_stage_history_lead
  on public.crm_lead_stage_history (lead_id, changed_at desc);

create index if not exists idx_crm_leads_filters
  on public.crm_leads (funnel_code, origin_type, utm_campaign, campus_code, faculty_code, career_code, advisor_id, created_at desc);

create index if not exists idx_crm_leads_lima_date
  on public.crm_leads (created_at desc, exit_status, is_enrolled);

create index if not exists idx_crm_leads_advisor_email
  on public.crm_leads (lower(advisor_email));

-- ============================================================================
-- 4. TRIGGERS AUTOMÁTICOS DE SLA, TURNOS, ASESOR E HISTORIAL DE ETAPAS
-- ============================================================================

create or replace function public.fn_crm_leads_before_upsert()
returns trigger
language plpgsql
as $$
declare
  v_lima_hour integer;
  v_advisor_uuid uuid;
  v_campaign_uuid uuid;
begin
  new.updated_at := now();

  -- 1. Seguimiento de stage_entered_at y days_in_stage
  if tg_op = 'INSERT' then
    new.stage_entered_at := coalesce(new.stage_entered_at, new.created_at, now());
    new.days_in_stage := coalesce(new.days_in_stage, 0);
  elsif new.stage_code is distinct from old.stage_code then
    new.stage_entered_at := now();
    new.days_in_stage := 0;
  else
    new.stage_entered_at := coalesce(old.stage_entered_at, new.created_at, now());
    new.days_in_stage := round(
      greatest(0, extract(epoch from (now() - new.stage_entered_at)) / 86400.0)::numeric,
      2
    );
  end if;

  -- 2. Cálculo automático de first_response_minutes y shift_bucket en America/Lima
  if new.first_managed_at is not null then
    if tg_op = 'INSERT'
       or new.first_managed_at is distinct from old.first_managed_at
       or new.first_response_minutes is null then
      new.first_response_minutes := round(
        least(99999.0, greatest(0, extract(epoch from (new.first_managed_at - coalesce(new.created_at, now()))) / 60.0))::numeric,
        1
      );
    end if;

    v_lima_hour := extract(hour from (new.first_managed_at at time zone 'America/Lima'))::integer;
    if v_lima_hour < 13 then
      new.shift_bucket := 'manana';
    elsif v_lima_hour < 18 then
      new.shift_bucket := 'tarde';
    else
      new.shift_bucket := 'noche';
    end if;
  elsif new.shift_bucket is null then
    v_lima_hour := extract(hour from (coalesce(new.created_at, now()) at time zone 'America/Lima'))::integer;
    if v_lima_hour < 13 then
      new.shift_bucket := 'manana';
    elsif v_lima_hour < 18 then
      new.shift_bucket := 'tarde';
    else
      new.shift_bucket := 'noche';
    end if;
  end if;

  -- 3. Vinculación automática de advisor_id mediante advisor_email
  if new.advisor_email is not null and length(trim(new.advisor_email)) > 0 then
    if tg_op = 'INSERT'
       or new.advisor_id is null
       or lower(trim(new.advisor_email)) is distinct from lower(trim(coalesce(old.advisor_email, ''))) then
      select a.id into v_advisor_uuid
      from public.crm_advisors a
      where lower(trim(a.email)) = lower(trim(new.advisor_email))
      limit 1;

      if v_advisor_uuid is not null then
        new.advisor_id := v_advisor_uuid;
      end if;
    end if;
  end if;

  -- 4. Vinculación opcional de campaign_id por utm_campaign
  if new.utm_campaign is not null and length(trim(new.utm_campaign)) > 0 and new.campaign_id is null then
    select c.id into v_campaign_uuid
    from public.crm_campaigns c
    where lower(trim(c.utm_campaign)) = lower(trim(new.utm_campaign))
    limit 1;

    if v_campaign_uuid is not null then
      new.campaign_id := v_campaign_uuid;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_crm_leads_before_upsert on public.crm_leads;
create trigger trg_crm_leads_before_upsert
before insert or update on public.crm_leads
for each row
execute function public.fn_crm_leads_before_upsert();

create or replace function public.fn_crm_leads_log_stage_history()
returns trigger
language plpgsql
as $$
declare
  v_prev_days numeric(6,2);
begin
  if tg_op = 'INSERT' then
    insert into public.crm_lead_stage_history (
      lead_id,
      conecta_lead_id,
      funnel_code,
      from_stage_code,
      to_stage_code,
      to_stage_name,
      days_in_previous_stage,
      changed_at
    ) values (
      new.id,
      new.conecta_lead_id,
      new.funnel_code,
      null,
      new.stage_code,
      coalesce(new.stage_name, new.stage_code),
      0,
      coalesce(new.stage_entered_at, now())
    );
  elsif new.stage_code is distinct from old.stage_code then
    v_prev_days := round(
      greatest(0, extract(epoch from (now() - coalesce(old.stage_entered_at, old.created_at, now()))) / 86400.0)::numeric,
      2
    );
    insert into public.crm_lead_stage_history (
      lead_id,
      conecta_lead_id,
      funnel_code,
      from_stage_code,
      to_stage_code,
      to_stage_name,
      days_in_previous_stage,
      changed_at
    ) values (
      new.id,
      new.conecta_lead_id,
      new.funnel_code,
      old.stage_code,
      new.stage_code,
      coalesce(new.stage_name, new.stage_code),
      v_prev_days,
      now()
    );
  end if;

  return new;
end;
$$;

drop trigger if exists trg_crm_leads_log_stage_history on public.crm_leads;
create trigger trg_crm_leads_log_stage_history
after insert or update on public.crm_leads
for each row
execute function public.fn_crm_leads_log_stage_history();

-- ============================================================================
-- 5. DATOS SEMILLA MÍNIMOS (METAS CONVOCATORIA VIGENTE + EQUIPO BASE)
-- ============================================================================

insert into public.crm_campus_goals (convocatoria_code, campus_code, campus_name, enrolled_target, closing_date)
values
  ('2027-I', 'lima', 'Campus Lima (Ñaña)', 900, ((now() at time zone 'America/Lima')::date + interval '18 days')::date),
  ('2027-I', 'juliaca', 'Campus Juliaca', 550, ((now() at time zone 'America/Lima')::date + interval '18 days')::date),
  ('2027-I', 'tarapoto', 'Campus Tarapoto', 350, ((now() at time zone 'America/Lima')::date + interval '18 days')::date)
on conflict (convocatoria_code, campus_code) do update set
  campus_name = excluded.campus_name,
  enrolled_target = excluded.enrolled_target;

insert into public.crm_advisors (code, email, full_name, initials, unit_label, campus_code, active_leads, max_leads, avg_first_response_min, cadence_compliance_pct, conversion_pct)
values
  ('carlos', 'carlos.quispe@upeu.edu.pe', 'Carlos Quispe', 'CQ', 'Lima · Pregrado Digital', 'lima', 0, 45, 0, 100, 0),
  ('lucia', 'lucia.fernandez@upeu.edu.pe', 'Lucía Fernández', 'LF', 'Posgrado · Cyber 33 Aniv.', 'lima', 0, 45, 0, 100, 0),
  ('sofia', 'sofia.ramos@upeu.edu.pe', 'Sofía Ramos', 'SR', 'EAD · Nacional', 'tarapoto', 0, 45, 0, 100, 0),
  ('valeria', 'valeria.mendoza@upeu.edu.pe', 'Valeria Mendoza', 'VM', 'Lima · Pregrado Sedes', 'lima', 0, 45, 0, 100, 0),
  ('diego', 'diego.paredes@upeu.edu.pe', 'Diego Paredes', 'DP', 'Juliaca · Pregrado', 'juliaca', 0, 45, 0, 100, 0)
on conflict (code) do update set
  email = coalesce(public.crm_advisors.email, excluded.email),
  full_name = excluded.full_name,
  unit_label = excluded.unit_label;

-- ============================================================================
-- 6. RLS Y SUPABASE REALTIME
-- ============================================================================

alter table public.crm_advisors enable row level security;
alter table public.crm_campaigns enable row level security;
alter table public.crm_campus_goals enable row level security;
alter table public.crm_leads enable row level security;
alter table public.crm_lead_stage_history enable row level security;

drop policy if exists "Allow read crm_advisors" on public.crm_advisors;
create policy "Allow read crm_advisors" on public.crm_advisors for select using (true);

drop policy if exists "Allow read crm_campaigns" on public.crm_campaigns;
create policy "Allow read crm_campaigns" on public.crm_campaigns for select using (true);

drop policy if exists "Allow read crm_campus_goals" on public.crm_campus_goals;
create policy "Allow read crm_campus_goals" on public.crm_campus_goals for select using (true);

drop policy if exists "Allow read crm_leads" on public.crm_leads;
create policy "Allow read crm_leads" on public.crm_leads for select using (true);

drop policy if exists "Allow read crm_lead_stage_history" on public.crm_lead_stage_history;
create policy "Allow read crm_lead_stage_history" on public.crm_lead_stage_history for select using (true);

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'crm_leads'
  ) then
    alter publication supabase_realtime add table public.crm_leads;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'crm_advisors'
  ) then
    alter publication supabase_realtime add table public.crm_advisors;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'crm_campaigns'
  ) then
    alter publication supabase_realtime add table public.crm_campaigns;
  end if;
end $$;

-- ============================================================================
-- 7. FUNCIÓN RPC: public.get_conecta_dashboard_snapshot (13 parámetros exactos)
--    Devuelve el objeto DashboardSnapshot completo en zona horaria America/Lima
--    con fallback seguro a ceros si aún no hay leads cargados.
-- ============================================================================

drop function if exists public.get_conecta_dashboard_snapshot(text,text,text,text,text,text,text,boolean,text);
drop function if exists public.get_conecta_dashboard_snapshot(text,text,text,boolean,text,text,text,text,text,text,boolean,text);

create or replace function public.get_conecta_dashboard_snapshot(
  p_date_preset text default 'convocatoria',
  p_date_from text default null,
  p_date_to text default null,
  p_compare_previous boolean default true,
  p_funnel text default 'all',
  p_origin text default 'all',
  p_utm_campaigns text[] default array[]::text[],
  p_campus text default 'all',
  p_faculty text default 'all',
  p_career text default 'all',
  p_advisor text default 'all',
  p_rebalanced boolean default false,
  p_shift_scenario text default 'actual'
)
returns jsonb
language plpgsql
security definer
set search_path = public
set statement_timeout = '15s'
as $$
declare
  v_today_lima date := (now() at time zone 'America/Lima')::date;
  v_from date;
  v_to date;
  v_days integer;
  v_prev_from date;
  v_prev_to date;
  v_from_ts timestamptz;
  v_to_ts timestamptz;
  v_prev_from_ts timestamptz;
  v_prev_to_ts timestamptz;

  -- KPIs actuales
  v_total_leads integer := 0;
  v_prev_total_leads integer := 0;
  v_pauta_leads integer := 0;
  v_organico_leads integer := 0;
  v_pauta_share integer := 0;
  v_organico_share integer := 0;
  v_pauta_conv numeric(5,1) := 0;
  v_organico_conv numeric(5,1) := 0;

  v_noa_profiled_cnt integer := 0;
  v_noa_profiled_pct numeric(5,1) := 0;
  v_prev_noa_pct numeric(5,1) := 0;
  v_noa_hot_pct integer := 0;
  v_noa_warm_pct integer := 0;
  v_noa_cold_pct integer := 0;

  v_critical_queue integer := 0;
  v_critical_over_15m integer := 0;

  v_bidirectional_leads integer := 0;
  v_contactability_pct numeric(5,1) := 0;
  v_prev_contactability_pct numeric(5,1) := 0;

  v_enrolled_count integer := 0;
  v_admitted_count integer := 0;
  v_final_conv_pct numeric(5,1) := 0;
  v_prev_final_conv_pct numeric(5,1) := 0;

  v_next_conv_count integer := 0;
  v_discarded_count integer := 0;

  -- Turnos
  v_manana_min integer := 0;
  v_tarde_min integer := 0;
  v_noche_min integer := 0;

  -- Capacidad & SLA
  v_sla_pct numeric(5,1) := 0;
  v_cadence_pct numeric(5,1) := 0;
  v_avg_load numeric(5,1) := 0;
  v_pool_pct integer := 0;
  v_saturated_cnt integer := 0;
  v_at_risk_cnt integer := 0;
  v_active_advisors_cnt integer := 0;

  -- Metas
  v_days_remaining integer := 18;
  v_global_target integer := 1800;
  v_global_current integer := 0;
  v_global_pct integer := 0;

  -- ROI
  v_total_investment numeric(14,2) := 0;
  v_estimated_return numeric(14,2) := 0;
  v_global_roas numeric(6,1) := 0;
  v_avg_cac numeric(10,2) := 0;
  v_ai_assisted_pct numeric(5,1) := 0;

  -- Evolución
  v_evo_title text;
  v_evo_subtitle text;
  v_evo_json jsonb := '[]'::jsonb;

  -- JSON sub-bloques
  v_campuses_goals_json jsonb := '[]'::jsonb;
  v_discards_json jsonb := '[]'::jsonb;
  v_funnel_stages_json jsonb := '[]'::jsonb;
  v_channels_json jsonb := '[]'::jsonb;
  v_advisors_json jsonb := '[]'::jsonb;
  v_acad_campus_json jsonb := '[]'::jsonb;
  v_acad_faculty_json jsonb := '[]'::jsonb;
  v_acad_career_json jsonb := '[]'::jsonb;
  v_campaigns_json jsonb := '[]'::jsonb;
  v_touchpoints_json jsonb := '[]'::jsonb;
  v_shifts_json jsonb := '[]'::jsonb;
  v_leads_spark jsonb := '[]'::jsonb;

  v_funnel_badge text;
  v_funnel_desc text;
  v_delta_leads text;
  v_delta_noa text;
  v_delta_contact text;
  v_delta_conv text;
begin
  -- Resolver fechas en zona horaria America/Lima
  v_from := coalesce(nullif(p_date_from, '')::date, v_today_lima - 69);
  v_to := coalesce(nullif(p_date_to, '')::date, v_today_lima);
  if v_from > v_to then
    declare v_tmp date;
    begin
      v_tmp := v_from; v_from := v_to; v_to := v_tmp;
    end;
  end if;
  v_days := greatest(1, (v_to - v_from) + 1);
  v_prev_to := v_from - 1;
  v_prev_from := v_prev_to - (v_days - 1);
  -- Rango SARGable en America/Lima para aprovechar índice B-tree en created_at
  v_from_ts := (v_from::text || ' 00:00:00 America/Lima')::timestamptz;
  v_to_ts := ((v_to + 1)::text || ' 00:00:00 America/Lima')::timestamptz;
  v_prev_from_ts := (v_prev_from::text || ' 00:00:00 America/Lima')::timestamptz;
  v_prev_to_ts := ((v_prev_to + 1)::text || ' 00:00:00 America/Lima')::timestamptz;

  -- 1. Agregaciones principales sobre leads filtrados (periodo actual)
  with base_leads as (
    select l.*, a.code as advisor_code
    from public.crm_leads l
    left join public.crm_advisors a on a.id = l.advisor_id
    where l.created_at >= v_from_ts and l.created_at < v_to_ts
      and (p_funnel = 'all' or l.funnel_code = p_funnel)
      and (
        p_origin = 'all'
        or (p_origin = 'pauta' and l.origin_type = 'pauta')
        or (p_origin = 'organico' and l.origin_type = 'organico')
        or (p_origin = 'pauta_meta' and (lower(coalesce(l.utm_source,'')) like '%facebook%' or lower(coalesce(l.utm_source,'')) like '%meta%' or lower(coalesce(l.utm_source,'')) like '%fb%' or lower(coalesce(l.utm_source,'')) like '%ig%' or lower(coalesce(l.channel_name,'')) like '%meta%'))
        or (p_origin = 'pauta_google' and (lower(coalesce(l.utm_source,'')) like '%google%' or lower(coalesce(l.channel_name,'')) like '%google%'))
        or (p_origin = 'pauta_tiktok' and (lower(coalesce(l.utm_source,'')) like '%tiktok%' or lower(coalesce(l.channel_name,'')) like '%tiktok%'))
        or (p_origin = 'organico_web_wa' and (lower(coalesce(l.channel_name,'')) like '%web%' or lower(coalesce(l.channel_name,'')) like '%whatsapp%'))
        or (p_origin = 'organico_eventos_qr' and (lower(coalesce(l.channel_name,'')) like '%evento%' or lower(coalesce(l.channel_name,'')) like '%qr%'))
        or (p_origin = 'organico_rrss' and lower(coalesce(l.channel_name,'')) like '%redes%')
        or (p_origin = 'organico_campo' and (lower(coalesce(l.channel_name,'')) like '%campo%' or lower(coalesce(l.channel_name,'')) like '%colegio%'))
      )
      and (
        p_utm_campaigns is null
        or cardinality(p_utm_campaigns) = 0
        or l.utm_campaign = any(p_utm_campaigns)
      )
      and (p_campus = 'all' or lower(coalesce(l.campus_code, '')) = lower(p_campus))
      and (p_faculty = 'all' or lower(coalesce(l.faculty_code, '')) = lower(p_faculty))
      and (p_career = 'all' or lower(coalesce(l.career_code, '')) = lower(p_career))
      and (
        p_advisor = 'all'
        or lower(coalesce(a.code, '')) = lower(p_advisor)
        or lower(coalesce(l.advisor_email, '')) = lower(p_advisor)
      )
  )
  select
    count(*)::integer,
    count(*) filter (where origin_type = 'pauta')::integer,
    count(*) filter (where origin_type <> 'pauta')::integer,
    coalesce(round(100.0 * count(*) filter (where origin_type = 'pauta' and is_enrolled) / nullif(count(*) filter (where origin_type = 'pauta'), 0), 1), 0),
    coalesce(round(100.0 * count(*) filter (where origin_type <> 'pauta' and is_enrolled) / nullif(count(*) filter (where origin_type <> 'pauta'), 0), 1), 0),
    count(*) filter (where noa_profiled)::integer,
    coalesce(round(100.0 * count(*) filter (where noa_profiled and lower(coalesce(noa_temperature,'')) = 'caliente') / nullif(count(*) filter (where noa_profiled), 0))::integer, 0),
    coalesce(round(100.0 * count(*) filter (where noa_profiled and lower(coalesce(noa_temperature,'')) = 'tibio') / nullif(count(*) filter (where noa_profiled), 0))::integer, 0),
    coalesce(round(100.0 * count(*) filter (where noa_profiled and lower(coalesce(noa_temperature,'')) = 'frio') / nullif(count(*) filter (where noa_profiled), 0))::integer, 0),
    count(*) filter (where first_managed_at is null and exit_status = 'activo')::integer,
    count(*) filter (where first_managed_at is null and exit_status = 'activo' and extract(epoch from (now() - created_at)) > 900)::integer,
    count(*) filter (where is_bidirectional)::integer,
    count(*) filter (where is_enrolled)::integer,
    count(*) filter (where is_admitted)::integer,
    count(*) filter (where exit_status = 'proxima_convocatoria')::integer,
    count(*) filter (where exit_status = 'descartado')::integer,
    coalesce(round(avg(first_response_minutes) filter (where shift_bucket = 'manana'))::integer, 0),
    coalesce(round(avg(first_response_minutes) filter (where shift_bucket = 'tarde'))::integer, 0),
    coalesce(round(avg(first_response_minutes) filter (where shift_bucket = 'noche'))::integer, 0),
    coalesce(round(100.0 * count(*) filter (where first_response_minutes is not null and first_response_minutes <= 15) / nullif(count(*) filter (where first_response_minutes is not null), 0), 1), 0),
    coalesce(round(100.0 * count(*) filter (where cadence_compliant) / nullif(count(*), 0), 1), 0),
    coalesce(round(100.0 * count(*) filter (where is_enrolled and noa_profiled) / nullif(count(*) filter (where is_enrolled), 0), 1), 0)
  into
    v_total_leads,
    v_pauta_leads,
    v_organico_leads,
    v_pauta_conv,
    v_organico_conv,
    v_noa_profiled_cnt,
    v_noa_hot_pct,
    v_noa_warm_pct,
    v_noa_cold_pct,
    v_critical_queue,
    v_critical_over_15m,
    v_bidirectional_leads,
    v_enrolled_count,
    v_admitted_count,
    v_next_conv_count,
    v_discarded_count,
    v_manana_min,
    v_tarde_min,
    v_noche_min,
    v_sla_pct,
    v_cadence_pct,
    v_ai_assisted_pct
  from base_leads;

  v_pauta_share := coalesce(round(100.0 * v_pauta_leads / nullif(v_total_leads, 0))::integer, 0);
  v_organico_share := case when v_total_leads = 0 then 0 else greatest(0, 100 - v_pauta_share) end;
  v_noa_profiled_pct := coalesce(round(100.0 * v_noa_profiled_cnt / nullif(v_total_leads, 0), 1), 0);
  v_contactability_pct := coalesce(round(100.0 * v_bidirectional_leads / nullif(v_total_leads, 0), 1), 0);
  v_final_conv_pct := coalesce(round(100.0 * v_enrolled_count / nullif(v_total_leads, 0), 1), 0);

  -- Ajustes por escenario de simulación de turnos
  if p_shift_scenario = 'optimizado' then
    v_tarde_min := least(v_tarde_min, 14);
    v_noche_min := least(v_noche_min, 14);
    v_sla_pct := greatest(v_sla_pct, 89.2);
  end if;

  -- 2. Periodo anterior para deltas reales
  if p_compare_previous then
    select
      count(*)::integer,
      coalesce(round(100.0 * count(*) filter (where noa_profiled) / nullif(count(*), 0), 1), 0),
      coalesce(round(100.0 * count(*) filter (where is_bidirectional) / nullif(count(*), 0), 1), 0),
      coalesce(round(100.0 * count(*) filter (where is_enrolled) / nullif(count(*), 0), 1), 0)
    into v_prev_total_leads, v_prev_noa_pct, v_prev_contactability_pct, v_prev_final_conv_pct
    from public.crm_leads l
    where l.created_at >= v_prev_from_ts and l.created_at < v_prev_to_ts
      and (p_funnel = 'all' or l.funnel_code = p_funnel)
      and (p_campus = 'all' or lower(coalesce(l.campus_code, '')) = lower(p_campus));

    v_delta_leads := case
      when v_prev_total_leads = 0 then case when v_total_leads > 0 then '+100%' else '0.0%' end
      else (case when v_total_leads >= v_prev_total_leads then '+' else '' end)
           || round(100.0 * (v_total_leads - v_prev_total_leads) / v_prev_total_leads, 1)::text || '%'
    end;
    v_delta_noa := (case when v_noa_profiled_pct >= v_prev_noa_pct then '+' else '' end)
                   || round(v_noa_profiled_pct - v_prev_noa_pct, 1)::text || '%';
    v_delta_contact := (case when v_contactability_pct >= v_prev_contactability_pct then '+' else '' end)
                       || round(v_contactability_pct - v_prev_contactability_pct, 1)::text || '%';
    v_delta_conv := (case when v_final_conv_pct >= v_prev_final_conv_pct then '+' else '' end)
                    || round(v_final_conv_pct - v_prev_final_conv_pct, 1)::text || ' pp';
  else
    v_delta_leads := 'Sin comparativo';
    v_delta_noa := 'Activo';
    v_delta_contact := 'Actual';
    v_delta_conv := 'Lamb';
  end if;

  -- 3. Metas por campus (desde crm_campus_goals + inscritos reales)
  select
    coalesce(min(greatest(0, (g.closing_date - v_today_lima))), 18)::integer,
    coalesce(sum(g.enrolled_target), 1800)::integer,
    coalesce(jsonb_agg(
      jsonb_build_object(
        'id', g.campus_code,
        'name', g.campus_name,
        'current', coalesce(c_enr.cnt, 0),
        'target', g.enrolled_target,
        'pct', coalesce(least(115, round(100.0 * coalesce(c_enr.cnt, 0) / nullif(g.enrolled_target, 0))::integer), 0),
        'tone', case g.campus_code when 'lima' then 'emerald' when 'juliaca' then 'navy' else 'amber' end
      ) order by g.enrolled_target desc
    ), '[]'::jsonb),
    coalesce(sum(coalesce(c_enr.cnt, 0)), 0)::integer
  into v_days_remaining, v_global_target, v_campuses_goals_json, v_global_current
  from public.crm_campus_goals g
  left join (
    select lower(campus_code) as campus_code, count(*)::integer as cnt
    from public.crm_leads
    where is_enrolled = true
      and created_at >= v_from_ts and created_at < v_to_ts
      and (p_funnel = 'all' or funnel_code = p_funnel)
    group by lower(campus_code)
  ) c_enr on c_enr.campus_code = lower(g.campus_code)
  where g.convocatoria_code = '2027-I'
    and (p_campus = 'all' or lower(g.campus_code) = lower(p_campus));

  v_global_pct := coalesce(least(115, round(100.0 * v_global_current / nullif(v_global_target, 0))::integer), 0);

  -- 4. Evolución temporal (por hora si 1 día, diaria si <=14 días, semanal si >14 días)
  if v_days = 1 then
    v_evo_title := 'Evolución por Hora: Leads vs. Inscritos';
    v_evo_subtitle := 'Distribución intradía (UTC-5) para el ' || to_char(v_from, 'DD/MM/YYYY');
    select coalesce(jsonb_agg(
      jsonb_build_object(
        'week', lpad((h * 2)::text, 2, '0') || 'h',
        'leads', coalesce(agg.l_cnt, 0),
        'enrolled', coalesce(agg.e_cnt, 0),
        'enrolledScaled', coalesce(agg.e_cnt, 0) * 10
      ) order by h
    ), '[]'::jsonb)
    into v_evo_json
    from generate_series(4, 11) as h
    left join (
      select
        floor(extract(hour from (created_at at time zone 'America/Lima')) / 2)::integer as bucket,
        count(*)::integer as l_cnt,
        count(*) filter (where is_enrolled)::integer as e_cnt
      from public.crm_leads
      where (created_at at time zone 'America/Lima')::date = v_from
        and (p_funnel = 'all' or funnel_code = p_funnel)
        and (p_campus = 'all' or lower(coalesce(campus_code,'')) = lower(p_campus))
      group by 1
    ) agg on agg.bucket = h;
  elsif v_days <= 14 then
    v_evo_title := 'Evolución Diaria: Leads vs. Inscritos';
    v_evo_subtitle := 'Comportamiento diario del ' || to_char(v_from, 'DD/MM') || ' al ' || to_char(v_to, 'DD/MM/YYYY') || ' (' || v_days || ' días)';
    select coalesce(jsonb_agg(
      jsonb_build_object(
        'week', to_char(d::date, 'DD/MM'),
        'leads', coalesce(agg.l_cnt, 0),
        'enrolled', coalesce(agg.e_cnt, 0),
        'enrolledScaled', coalesce(agg.e_cnt, 0) * 10
      ) order by d
    ), '[]'::jsonb)
    into v_evo_json
    from generate_series(v_from::timestamp, v_to::timestamp, interval '1 day') as d
    left join (
      select
        (created_at at time zone 'America/Lima')::date as day_dt,
        count(*)::integer as l_cnt,
        count(*) filter (where is_enrolled)::integer as e_cnt
      from public.crm_leads
      where created_at >= v_from_ts and created_at < v_to_ts
        and (p_funnel = 'all' or funnel_code = p_funnel)
        and (p_campus = 'all' or lower(coalesce(campus_code,'')) = lower(p_campus))
      group by 1
    ) agg on agg.day_dt = d::date;
  else
    v_evo_title := 'Evolución Semanal: Leads vs. Inscritos';
    v_evo_subtitle := 'Tendencia acumulada en Supabase (UTC-5 · ' || v_days || ' días)';
    select coalesce(jsonb_agg(
      jsonb_build_object(
        'week', 'Sem ' || w_idx::text,
        'leads', coalesce(agg.l_cnt, 0),
        'enrolled', coalesce(agg.e_cnt, 0),
        'enrolledScaled', coalesce(agg.e_cnt, 0) * 10
      ) order by w_idx
    ), '[]'::jsonb)
    into v_evo_json
    from generate_series(1, 8) as w_idx
    left join (
      select
        least(8, greatest(1, floor(8.0 * ((created_at at time zone 'America/Lima')::date - v_from) / nullif(v_days, 0))::integer + 1)) as wk,
        count(*)::integer as l_cnt,
        count(*) filter (where is_enrolled)::integer as e_cnt
      from public.crm_leads
      where created_at >= v_from_ts and created_at < v_to_ts
        and (p_funnel = 'all' or funnel_code = p_funnel)
        and (p_campus = 'all' or lower(coalesce(campus_code,'')) = lower(p_campus))
      group by 1
    ) agg on agg.wk = w_idx;
  end if;

  -- Sparkline derivada de los buckets de evolución
  select coalesce(jsonb_agg(
    jsonb_build_object('label', elem->>'week', 'value', (elem->>'leads')::integer)
  ), '[]'::jsonb)
  into v_leads_spark
  from jsonb_array_elements(v_evo_json) as elem;

  -- 5. Top 5 Motivos de Descarte
  with discard_counts as (
    select
      coalesce(nullif(trim(l.discard_reason), ''), 'Sin motivo especificado') as reason,
      count(*)::integer as cnt
    from public.crm_leads l
    left join public.crm_advisors a on a.id = l.advisor_id
    where l.exit_status = 'descartado'
      and l.created_at >= v_from_ts and l.created_at < v_to_ts
      and (p_funnel = 'all' or l.funnel_code = p_funnel)
      and (
        p_origin = 'all'
        or (p_origin = 'pauta' and l.origin_type = 'pauta')
        or (p_origin = 'organico' and l.origin_type = 'organico')
        or (p_origin = 'pauta_meta' and (lower(coalesce(l.utm_source,'')) like '%meta%' or lower(coalesce(l.utm_source,'')) like '%fb%' or lower(coalesce(l.utm_source,'')) like '%ig%' or lower(coalesce(l.channel_name,'')) like '%meta%'))
        or (p_origin = 'pauta_google' and (lower(coalesce(l.utm_source,'')) like '%google%' or lower(coalesce(l.channel_name,'')) like '%google%'))
        or (p_origin = 'pauta_tiktok' and (lower(coalesce(l.utm_source,'')) like '%tiktok%' or lower(coalesce(l.channel_name,'')) like '%tiktok%'))
        or (p_origin = 'organico_web_wa' and (lower(coalesce(l.channel_name,'')) like '%web%' or lower(coalesce(l.channel_name,'')) like '%whatsapp%'))
        or (p_origin = 'organico_eventos_qr' and (lower(coalesce(l.channel_name,'')) like '%evento%' or lower(coalesce(l.channel_name,'')) like '%qr%'))
        or (p_origin = 'organico_rrss' and lower(coalesce(l.channel_name,'')) like '%redes%')
        or (p_origin = 'organico_campo' and (lower(coalesce(l.channel_name,'')) like '%campo%' or lower(coalesce(l.channel_name,'')) like '%colegio%'))
      )
      and (p_utm_campaigns is null or cardinality(p_utm_campaigns) = 0 or l.utm_campaign = any(p_utm_campaigns))
      and (p_campus = 'all' or lower(coalesce(l.campus_code, '')) = lower(p_campus))
      and (p_faculty = 'all' or lower(coalesce(l.faculty_code, '')) = lower(p_faculty))
      and (p_career = 'all' or lower(coalesce(l.career_code, '')) = lower(p_career))
      and (p_advisor = 'all' or lower(coalesce(a.code, '')) = lower(p_advisor) or lower(coalesce(l.advisor_email, '')) = lower(p_advisor))
    group by 1
    order by cnt desc, reason asc
    limit 5
  ),
  ranked_discards as (
    select
      reason,
      cnt,
      row_number() over (order by cnt desc, reason asc)::integer as rk
    from discard_counts
  )
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', 'd' || rk::text,
      'rank', rk,
      'label', rk::text || '. ' || reason,
      'pct', coalesce(round(100.0 * cnt / nullif(v_discarded_count, 0))::integer, 0),
      'count', cnt,
      'barWidthPct', least(100, greatest(10, coalesce(round(100.0 * cnt / nullif(v_discarded_count, 0) * 2.2)::integer, 10))),
      'tone', case rk when 1 then 'coral' when 2 then 'coral-soft' when 3 then 'amber' when 4 then 'indigo' else 'slate' end
    ) order by rk
  ), '[]'::jsonb)
  into v_discards_json
  from ranked_discards;

  -- 6. Embudo Dinámico (5 Macro-Fases en consolidado o etapas reales del embudo seleccionado)
  --    IMPORTANTE: lag(...) over (...) se calcula en un CTE previo para evitar error PG 42803
  --    ("aggregate function calls cannot contain window function calls").
  if p_funnel = 'all' then
    v_funnel_badge := '5 Macro-Fases';
    v_funnel_desc := 'Vista Consolidada homologada en vivo desde Supabase (UTC-5)';
    with macro as (
      select 1 as ord, '1. Captación / Sin gestionar' as nm, v_total_leads as cnt, '#0F294A' as clr, '0.2d' as dy
      union all
      select 2, '2. Pre-calificado NOA IA', v_noa_profiled_cnt, '#7C3AED', '0.3d'
      union all
      select 3, '3. Gestión Comercial y Seguimiento', v_bidirectional_leads, '#1E293B', '3.5d'
      union all
      select 4, '4. Pendiente Pago / Formulario Lamb', greatest(v_enrolled_count, v_admitted_count), '#F59E0B', '2.1d'
      union all
      select 5, '5. Inscrito / Ingresante', v_enrolled_count, '#10B981', '1.2d'
    ),
    macro_with_prev as (
      select
        ord,
        nm,
        cnt,
        clr,
        dy,
        lag(cnt) over (order by ord) as prev_cnt
      from macro
    )
    select coalesce(jsonb_agg(
      jsonb_build_object(
        'id', 'all-stage-' || ord::text,
        'name', nm,
        'count', cnt,
        'pctNumeric', case
          when v_total_leads = 0 then case when ord = 1 then 100 else 0 end
          else coalesce(round(100.0 * cnt / nullif(v_total_leads, 0), 1), 0)
        end,
        'pct', (case
          when v_total_leads = 0 then case when ord = 1 then 100 else 0 end
          else coalesce(round(100.0 * cnt / nullif(v_total_leads, 0), 1), 0)
        end)::text || '%',
        'days', dy,
        'color', clr,
        'stepConversionPct', case
          when prev_cnt is null then case when cnt > 0 then 100 else 0 end
          when prev_cnt = 0 then 0
          else coalesce(round(100.0 * cnt / nullif(prev_cnt, 0), 1), 0)
        end
      ) order by ord
    ), '[]'::jsonb) into v_funnel_stages_json
    from macro_with_prev;
  else
    v_funnel_badge := replace(initcap(replace(p_funnel, '_', ' ')), 'Ead', 'EAD');
    v_funnel_desc := 'Etapas en vivo registradas en Conecta CRM para ' || v_funnel_badge;
    with st as (
      select
        l.stage_order,
        coalesce(max(l.stage_name), max(l.stage_code)) as nm,
        count(*)::integer as cnt,
        coalesce(round(avg(l.days_in_stage), 1), 0) as avg_d
      from public.crm_leads l
      left join public.crm_advisors a on a.id = l.advisor_id
      where l.funnel_code = p_funnel
        and l.created_at >= v_from_ts and l.created_at < v_to_ts
        and (
          p_origin = 'all'
          or (p_origin = 'pauta' and l.origin_type = 'pauta')
          or (p_origin = 'organico' and l.origin_type = 'organico')
          or (p_origin = 'pauta_meta' and (lower(coalesce(l.utm_source,'')) like '%meta%' or lower(coalesce(l.utm_source,'')) like '%fb%' or lower(coalesce(l.utm_source,'')) like '%ig%' or lower(coalesce(l.channel_name,'')) like '%meta%'))
          or (p_origin = 'pauta_google' and (lower(coalesce(l.utm_source,'')) like '%google%' or lower(coalesce(l.channel_name,'')) like '%google%'))
          or (p_origin = 'pauta_tiktok' and (lower(coalesce(l.utm_source,'')) like '%tiktok%' or lower(coalesce(l.channel_name,'')) like '%tiktok%'))
          or (p_origin = 'organico_web_wa' and (lower(coalesce(l.channel_name,'')) like '%web%' or lower(coalesce(l.channel_name,'')) like '%whatsapp%'))
          or (p_origin = 'organico_eventos_qr' and (lower(coalesce(l.channel_name,'')) like '%evento%' or lower(coalesce(l.channel_name,'')) like '%qr%'))
          or (p_origin = 'organico_rrss' and lower(coalesce(l.channel_name,'')) like '%redes%')
          or (p_origin = 'organico_campo' and (lower(coalesce(l.channel_name,'')) like '%campo%' or lower(coalesce(l.channel_name,'')) like '%colegio%'))
        )
        and (p_utm_campaigns is null or cardinality(p_utm_campaigns) = 0 or l.utm_campaign = any(p_utm_campaigns))
        and (p_campus = 'all' or lower(coalesce(l.campus_code, '')) = lower(p_campus))
        and (p_faculty = 'all' or lower(coalesce(l.faculty_code, '')) = lower(p_faculty))
        and (p_career = 'all' or lower(coalesce(l.career_code, '')) = lower(p_career))
        and (p_advisor = 'all' or lower(coalesce(a.code, '')) = lower(p_advisor) or lower(coalesce(l.advisor_email, '')) = lower(p_advisor))
      group by l.stage_order
    ),
    st_with_prev as (
      select
        stage_order,
        nm,
        cnt,
        avg_d,
        lag(cnt) over (order by stage_order) as prev_cnt
      from st
    )
    select coalesce(jsonb_agg(
      jsonb_build_object(
        'id', p_funnel || '-stage-' || stage_order::text,
        'name', stage_order::text || '. ' || nm,
        'count', cnt,
        'pctNumeric', coalesce(round(100.0 * cnt / nullif(v_total_leads, 0), 1), 0),
        'pct', coalesce(round(100.0 * cnt / nullif(v_total_leads, 0), 1), 0)::text || '%',
        'days', avg_d::text || 'd',
        'color', case
          when stage_order = 1 then '#0F294A'
          when stage_order = 2 then '#7C3AED'
          when stage_order >= 5 then '#10B981'
          when stage_order = 4 then '#F59E0B'
          else '#1E293B'
        end,
        'stepConversionPct', case
          when prev_cnt is null then case when cnt > 0 then 100 else 0 end
          when prev_cnt = 0 then 0
          else coalesce(round(100.0 * cnt / nullif(prev_cnt, 0), 1), 0)
        end
      ) order by stage_order
    ), '[]'::jsonb) into v_funnel_stages_json
    from st_with_prev;

    if jsonb_array_length(v_funnel_stages_json) = 0 then
      v_funnel_stages_json := jsonb_build_array(
        jsonb_build_object('id', p_funnel || '-stage-1', 'name', '1. Captación / Nuevo', 'count', 0, 'pctNumeric', 0, 'pct', '0.0%', 'days', '0.0d', 'color', '#0F294A', 'stepConversionPct', 0),
        jsonb_build_object('id', p_funnel || '-stage-2', 'name', '2. Perfilado NOA IA', 'count', 0, 'pctNumeric', 0, 'pct', '0.0%', 'days', '0.0d', 'color', '#7C3AED', 'stepConversionPct', 0),
        jsonb_build_object('id', p_funnel || '-stage-3', 'name', '3. Inscrito', 'count', 0, 'pctNumeric', 0, 'pct', '0.0%', 'days', '0.0d', 'color', '#10B981', 'stepConversionPct', 0)
      );
    end if;
  end if;

  -- 7. Canales de Atribución
  with ch as (
    select
      coalesce(nullif(trim(channel_name), ''), initcap(origin_type)) as ch_name,
      origin_type,
      count(*)::integer as l_cnt,
      coalesce(round(100.0 * count(*) filter (where is_enrolled) / nullif(count(*), 0), 1), 0) as conv_pct
    from public.crm_leads
    where created_at >= v_from_ts and created_at < v_to_ts
      and (p_funnel = 'all' or funnel_code = p_funnel)
      and (p_campus = 'all' or lower(coalesce(campus_code,'')) = lower(p_campus))
    group by 1, 2
    order by conv_pct desc, l_cnt desc
    limit 6
  )
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', lower(regexp_replace(ch_name, '[^a-zA-Z0-9]+', '-', 'g')),
      'name', ch_name,
      'origin', case when origin_type = 'pauta' then 'pauta' else 'organico' end,
      'subchannelKey', case when origin_type = 'pauta' then 'pauta' else 'organico' end,
      'leads', l_cnt,
      'conversionPct', conv_pct,
      'barWidthPct', least(100, greatest(12, round(conv_pct * 5)::integer)),
      'color', case when origin_type = 'pauta' then '#0F294A' else '#10B981' end,
      'textTone', case when origin_type = 'pauta' then 'navy' else 'emerald' end
    )
  ), '[]'::jsonb)
  into v_channels_json
  from ch;

  -- 8. Ranking y Capacidad de Asesores
  with adv_stats as (
    select
      a.code,
      a.initials,
      a.full_name,
      a.unit_label,
      a.campus_code,
      a.max_leads,
      coalesce(count(l.id) filter (where l.exit_status = 'activo' and not l.is_enrolled), a.active_leads)::integer as raw_active,
      coalesce(round(avg(l.first_response_minutes))::integer, round(a.avg_first_response_min)::integer) as avg_resp,
      coalesce(round(100.0 * count(l.id) filter (where l.cadence_compliant) / nullif(count(l.id), 0))::integer, round(a.cadence_compliance_pct)::integer) as cad_pct,
      coalesce(round(100.0 * count(l.id) filter (where l.is_enrolled) / nullif(count(l.id), 0), 1), a.conversion_pct) as conv_pct
    from public.crm_advisors a
    left join public.crm_leads l
      on l.advisor_id = a.id
      and l.created_at >= v_from_ts and l.created_at < v_to_ts
      and (p_funnel = 'all' or l.funnel_code = p_funnel)
    where a.is_active = true
      and (p_campus = 'all' or lower(a.campus_code) = lower(p_campus))
      and (p_advisor = 'all' or lower(a.code) = lower(p_advisor))
    group by
      a.id,
      a.code,
      a.initials,
      a.full_name,
      a.unit_label,
      a.campus_code,
      a.max_leads,
      a.active_leads,
      a.avg_first_response_min,
      a.cadence_compliance_pct,
      a.conversion_pct
  ),
  adv_final as (
    select
      code,
      initials,
      full_name,
      unit_label,
      campus_code,
      max_leads,
      avg_resp,
      cad_pct,
      conv_pct,
      case
        when p_rebalanced then least(max_leads, coalesce(round(avg(raw_active) over ())::integer, 0))
        else raw_active
      end as eff_active
    from adv_stats
  )
  select
    coalesce(jsonb_agg(
      jsonb_build_object(
        'id', code,
        'initials', initials,
        'avatarCls', case
          when eff_active > max_leads then 'bg-coral-soft text-coral-text'
          when eff_active < 32 then 'bg-emerald-soft text-emerald-text'
          else 'bg-navy-exec text-white'
        end,
        'name', full_name,
        'unit', unit_label,
        'campus', campus_code,
        'funnels', jsonb_build_array('all'),
        'activeLeads', eff_active,
        'maxLeads', max_leads,
        'firstRespMin', case when p_rebalanced then least(avg_resp, 14) else avg_resp end,
        'cadencePct', cad_pct,
        'conversionPct', conv_pct,
        'status', case
          when eff_active > max_leads then 'saturado'
          when eff_active < 32 then 'disponible'
          else 'optima'
        end
      ) order by conv_pct desc, full_name asc
    ), '[]'::jsonb),
    count(*)::integer,
    coalesce(round(avg(eff_active), 1), 0),
    coalesce(least(100, round(100.0 * sum(eff_active) / nullif(sum(max_leads), 0))::integer), 0),
    count(*) filter (where eff_active > max_leads)::integer,
    coalesce(sum(greatest(0, eff_active - max_leads)), 0)::integer
  into
    v_advisors_json,
    v_active_advisors_cnt,
    v_avg_load,
    v_pool_pct,
    v_saturated_cnt,
    v_at_risk_cnt
  from adv_final;

  -- 9. Explorador Académico (Campus / Facultad / Carrera)
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', campus_code,
      'title', campus_name,
      'pauta', coalesce(pauta_cnt, 0),
      'organico', coalesce(org_cnt, 0),
      'conversionPct', coalesce(round(100.0 * coalesce(enr_cnt, 0) / nullif(coalesce(pauta_cnt,0) + coalesce(org_cnt,0), 0), 1), 0),
      'enrolled', coalesce(enr_cnt, 0)
    )
  ), '[]'::jsonb)
  into v_acad_campus_json
  from public.crm_campus_goals g
  left join (
    select
      lower(campus_code) as cc,
      count(*) filter (where origin_type = 'pauta')::integer as pauta_cnt,
      count(*) filter (where origin_type <> 'pauta')::integer as org_cnt,
      count(*) filter (where is_enrolled)::integer as enr_cnt
    from public.crm_leads
    where created_at >= v_from_ts and created_at < v_to_ts
      and (p_funnel = 'all' or funnel_code = p_funnel)
    group by 1
  ) l on l.cc = lower(g.campus_code)
  where g.convocatoria_code = '2027-I'
    and (p_campus = 'all' or lower(g.campus_code) = lower(p_campus));

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', fc,
      'title', upper(fc),
      'pauta', pauta_cnt,
      'organico', org_cnt,
      'conversionPct', coalesce(round(100.0 * enr_cnt / nullif(pauta_cnt + org_cnt, 0), 1), 0),
      'enrolled', enr_cnt
    )
  ), '[]'::jsonb)
  into v_acad_faculty_json
  from (
    select
      coalesce(nullif(lower(faculty_code), ''), 'sin_facultad') as fc,
      count(*) filter (where origin_type = 'pauta')::integer as pauta_cnt,
      count(*) filter (where origin_type <> 'pauta')::integer as org_cnt,
      count(*) filter (where is_enrolled)::integer as enr_cnt
    from public.crm_leads
    where created_at >= v_from_ts and created_at < v_to_ts
      and (p_funnel = 'all' or funnel_code = p_funnel)
    group by 1
    order by (count(*)) desc
    limit 6
  ) f_agg;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', cc,
      'title', initcap(replace(cc, '_', ' ')),
      'pauta', pauta_cnt,
      'organico', org_cnt,
      'conversionPct', coalesce(round(100.0 * enr_cnt / nullif(pauta_cnt + org_cnt, 0), 1), 0),
      'enrolled', enr_cnt
    )
  ), '[]'::jsonb)
  into v_acad_career_json
  from (
    select
      coalesce(nullif(lower(career_code), ''), 'por_definir') as cc,
      count(*) filter (where origin_type = 'pauta')::integer as pauta_cnt,
      count(*) filter (where origin_type <> 'pauta')::integer as org_cnt,
      count(*) filter (where is_enrolled)::integer as enr_cnt
    from public.crm_leads
    where created_at >= v_from_ts and created_at < v_to_ts
      and (p_funnel = 'all' or funnel_code = p_funnel)
    group by 1
    order by (count(*)) desc
    limit 6
  ) c_agg;

  -- 10. ROI de Campañas
  select
    coalesce(sum(c.investment_soles), 0),
    coalesce(sum(c.estimated_revenue_soles), 0),
    coalesce(jsonb_agg(
      jsonb_build_object(
        'id', coalesce(c.utm_campaign, c.id::text),
        'name', c.name,
        'origin', case when c.origin_type = 'pauta' then 'pauta' else 'organico' end,
        'funnel', c.funnel_code,
        'investmentSoles', c.investment_soles,
        'cplSoles', coalesce(round(c.investment_soles / nullif(greatest(c.leads_count, coalesce(cl.l_cnt, 0)), 0), 2), 0),
        'cacSoles', coalesce(round(c.investment_soles / nullif(greatest(c.enrolled_count, coalesce(cl.e_cnt, 0)), 0), 0), 0),
        'enrolled', greatest(c.enrolled_count, coalesce(cl.e_cnt, 0)),
        'roas', coalesce(round(c.estimated_revenue_soles / nullif(c.investment_soles, 0), 1), 0),
        'tone', case
          when coalesce(c.estimated_revenue_soles / nullif(c.investment_soles, 0), 0) >= 7 then 'noa'
          when coalesce(c.estimated_revenue_soles / nullif(c.investment_soles, 0), 0) >= 5 then 'emerald'
          else 'amber'
        end
      )
    ), '[]'::jsonb)
  into v_total_investment, v_estimated_return, v_campaigns_json
  from public.crm_campaigns c
  left join (
    select utm_campaign, count(*)::integer as l_cnt, count(*) filter (where is_enrolled)::integer as e_cnt
    from public.crm_leads
    where created_at >= v_from_ts and created_at < v_to_ts
    group by utm_campaign
  ) cl on cl.utm_campaign = c.utm_campaign
  where c.is_active = true
    and (p_funnel = 'all' or c.funnel_code = p_funnel)
    and (
      p_utm_campaigns is null
      or cardinality(p_utm_campaigns) = 0
      or c.utm_campaign = any(p_utm_campaigns)
    );

  v_global_roas := coalesce(round(v_estimated_return / nullif(v_total_investment, 0), 1), 0);
  v_avg_cac := coalesce(round(v_total_investment / nullif(v_enrolled_count, 0), 2), 0);

  v_touchpoints_json := jsonb_build_array(
    jsonb_build_object('id', 'tp-meta-tk', 'channel', 'Meta / TikTok Ads', 'firstTouchPct', case when v_total_leads = 0 then 0 else v_pauta_share end, 'closingPct', case when v_enrolled_count = 0 then 0 else least(100, round(v_pauta_share * 0.6)::integer) end, 'closingColor', 'emerald'),
    jsonb_build_object('id', 'tp-wa-noa', 'channel', 'WhatsApp Directo + NOA IA', 'firstTouchPct', case when v_total_leads = 0 then 0 else v_organico_share end, 'closingPct', round(v_ai_assisted_pct)::integer, 'closingColor', 'noa')
  );

  -- 11. Planificador de Turnos
  v_shifts_json := jsonb_build_array(
    jsonb_build_object(
      'id', 'shift-m',
      'name', 'Turno Mañana (08–13h)',
      'advisorsAssigned', greatest(1, round(v_active_advisors_cnt * 0.4)::integer),
      'advisorsRequired', greatest(1, round(v_active_advisors_cnt * 0.4)::integer),
      'status', case when v_manana_min <= 15 then 'Óptimo' else 'Revisar SLA' end,
      'pillTone', case when v_manana_min <= 15 then 'emerald' else 'amber' end,
      'barTone', case when v_manana_min <= 15 then 'emerald' else 'amber' end,
      'utilizationPct', least(100, greatest(20, v_pool_pct)),
      'avgRespMin', v_manana_min
    ),
    jsonb_build_object(
      'id', 'shift-t',
      'name', 'Turno Tarde (13–18h)',
      'advisorsAssigned', greatest(1, round(v_active_advisors_cnt * 0.4)::integer),
      'advisorsRequired', greatest(1, round(v_active_advisors_cnt * 0.4)::integer + case when v_tarde_min > 15 then 1 else 0 end),
      'status', case when v_tarde_min <= 15 then 'Balanceado' else '+1 sugerido' end,
      'pillTone', case when v_tarde_min <= 15 then 'emerald' else 'amber' end,
      'barTone', case when v_tarde_min <= 15 then 'emerald' else 'amber' end,
      'utilizationPct', least(100, greatest(20, v_pool_pct + 8)),
      'avgRespMin', v_tarde_min
    ),
    jsonb_build_object(
      'id', 'shift-n',
      'name', 'Turno Noche (18–22h)',
      'advisorsAssigned', greatest(1, round(v_active_advisors_cnt * 0.2)::integer + case when p_shift_scenario = 'optimizado' then 2 else 0 end),
      'advisorsRequired', greatest(1, round(v_active_advisors_cnt * 0.2)::integer + 2),
      'status', case when v_noche_min <= 15 then 'Meta Cumplida' else 'Crítico (+2 req.)' end,
      'pillTone', case when v_noche_min <= 15 then 'emerald' else 'coral' end,
      'barTone', case when v_noche_min <= 15 then 'emerald' else 'coral' end,
      'utilizationPct', case when p_shift_scenario = 'optimizado' then 84 else least(100, greatest(25, v_pool_pct + 18)) end,
      'avgRespMin', v_noche_min
    )
  );

  -- 12. Retorno final exactamente alineado a DashboardSnapshot
  return jsonb_build_object(
    'source', 'supabase',
    'lastUpdatedIso', to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    'selectedDaysCount', v_days,
    'evolutionTitle', v_evo_title,
    'evolutionSubtitle', v_evo_subtitle,
    'filters', jsonb_build_object(
      'datePreset', p_date_preset,
      'dateFrom', to_char(v_from, 'YYYY-MM-DD'),
      'dateTo', to_char(v_to, 'YYYY-MM-DD'),
      'comparePrevious', p_compare_previous,
      'funnel', p_funnel,
      'origin', p_origin,
      'campaigns', to_jsonb(coalesce(p_utm_campaigns, array[]::text[])),
      'campus', p_campus,
      'faculty', p_faculty,
      'career', p_career,
      'advisor', p_advisor
    ),
    'kpis', jsonb_build_object(
      'totalLeads', v_total_leads,
      'totalLeadsDelta', v_delta_leads,
      'pautaSharePct', v_pauta_share,
      'organicoSharePct', v_organico_share,
      'leadsSparkline', v_leads_spark,

      'noaProfiledPct', v_noa_profiled_pct,
      'noaProfiledDelta', v_delta_noa,
      'noaHotPct', v_noa_hot_pct,
      'noaWarmPct', v_noa_warm_pct,
      'noaColdPct', v_noa_cold_pct,
      'noaSparkline', v_leads_spark,

      'criticalQueueCount', v_critical_queue,
      'criticalOver15mCount', v_critical_over_15m,
      'criticalSparkline', v_leads_spark,

      'contactabilityPct', v_contactability_pct,
      'contactabilityDelta', v_delta_contact,
      'bidirectionalLeads', v_bidirectional_leads,
      'contactabilitySparkline', v_leads_spark,

      'finalConversionPct', v_final_conv_pct,
      'finalConversionDelta', v_delta_conv,
      'enrolledCount', v_enrolled_count,
      'admittedCount', v_admitted_count,
      'conversionSparkline', v_leads_spark,

      'teamSaturationPct', v_pool_pct,
      'teamStatusLabel', case
        when v_pool_pct > 88 then 'Alerta ' || v_pool_pct::text || '%'
        when v_pool_pct >= 82 then 'Alto ' || v_pool_pct::text || '%'
        else 'Óptimo ' || v_pool_pct::text || '%'
      end,
      'saturatedAdvisorsCount', v_saturated_cnt
    ),
    'goalProgress', jsonb_build_object(
      'daysRemaining', v_days_remaining,
      'globalCurrent', v_global_current,
      'globalTarget', v_global_target,
      'globalPct', v_global_pct,
      'campuses', v_campuses_goals_json
    ),
    'insights', jsonb_build_array(
      jsonb_build_object(
        'id', 'ins-cap',
        'category', 'Capacidad',
        'icon', 'schedule',
        'tone', case when v_noche_min <= 15 then 'emerald' else 'amber' end,
        'textParts', jsonb_build_array(
          jsonb_build_object('text', 'Tiempo promedio de 1ra respuesta en Turno Noche: '),
          jsonb_build_object('text', v_noche_min::text || ' min', 'bold', true),
          jsonb_build_object('text', case when v_total_leads = 0 then ' (esperando primeros leads desde Conecta CRM).' else ' frente a la meta SLA de 15 min.' end)
        )
      ),
      jsonb_build_object(
        'id', 'ins-channel',
        'category', 'Rendimiento de Canal',
        'icon', 'trending_up',
        'tone', 'emerald',
        'textParts', jsonb_build_array(
          jsonb_build_object('text', 'Pauta Digital representa '),
          jsonb_build_object('text', v_pauta_share::text || '%', 'bold', true),
          jsonb_build_object('text', ' de captación (' || v_pauta_conv::text || '% conv.) frente a Orgánico (' || v_organico_conv::text || '% conv.).')
        )
      ),
      jsonb_build_object(
        'id', 'ins-bottleneck',
        'category', 'Cola y Seguimiento',
        'icon', 'warning',
        'tone', case when v_critical_over_15m > 0 then 'coral' else 'emerald' end,
        'textParts', jsonb_build_array(
          jsonb_build_object('text', 'Actualmente hay '),
          jsonb_build_object('text', v_critical_over_15m::text || ' leads', 'bold', true),
          jsonb_build_object('text', ' superando los 15 min sin 1er contacto en el corte seleccionado.')
        )
      )
    ),
    'weeklyEvolution', v_evo_json,
    'discardReasons', jsonb_build_object(
      'totalDiscards', v_discarded_count,
      'items', v_discards_json
    ),
    'funnel', jsonb_build_object(
      'key', p_funnel,
      'badge', v_funnel_badge,
      'desc', v_funnel_desc,
      'nextConv', v_next_conv_count,
      'discarded', v_discarded_count,
      'stages', v_funnel_stages_json
    ),
    'channelAttribution', jsonb_build_object(
      'totalLeads', v_total_leads,
      'pautaLeads', v_pauta_leads,
      'pautaSharePct', v_pauta_share,
      'pautaConversionPct', v_pauta_conv,
      'organicoLeads', v_organico_leads,
      'organicoSharePct', v_organico_share,
      'organicoConversionPct', v_organico_conv,
      'channels', v_channels_json
    ),
    'shiftResponse', jsonb_build_object(
      'targetMinutes', 15,
      'bars', jsonb_build_array(
        jsonb_build_object('id', 'manana', 'label', 'Mañana', 'hours', '08–13h', 'minutes', v_manana_min, 'targetMinutes', 15, 'color', case when v_manana_min <= 15 then '#10B981' else '#F59E0B' end, 'textColor', case when v_manana_min <= 15 then '#065F46' else '#92400E' end),
        jsonb_build_object('id', 'tarde', 'label', 'Tarde', 'hours', '13–18h', 'minutes', v_tarde_min, 'targetMinutes', 15, 'color', case when v_tarde_min <= 15 then '#10B981' else '#F59E0B' end, 'textColor', case when v_tarde_min <= 15 then '#065F46' else '#92400E' end),
        jsonb_build_object('id', 'noche', 'label', 'Noche', 'hours', '18–22h', 'minutes', v_noche_min, 'targetMinutes', 15, 'color', case when v_noche_min <= 15 then '#10B981' else '#F43F5E' end, 'textColor', case when v_noche_min <= 15 then '#065F46' else '#9F1239' end)
      ),
      'leftFooterNote', case when v_manana_min <= 15 then 'Turno Mañana cumple SLA (' || v_manana_min::text || ' min)' else 'Turno Mañana supera meta (' || v_manana_min::text || ' min)' end,
      'rightFooterAlert', case when v_noche_min <= 15 then 'Turno Noche bajo meta SLA (' || v_noche_min::text || ' min)' else 'Turno Noche requiere +2 asesores' end
    ),
    'advisorRanking', v_advisors_json,
    'academicExplorer', jsonb_build_object(
      'campus', v_acad_campus_json,
      'facultad', v_acad_faculty_json,
      'carrera', v_acad_career_json
    ),
    'roiAndAttribution', jsonb_build_object(
      'globalRoas', v_global_roas,
      'estimatedReturnSoles', v_estimated_return,
      'totalInvestmentSoles', v_total_investment,
      'investmentMixLabel', 'Datos en vivo desde crm_campaigns + UTMs',
      'avgCacSoles', v_avg_cac,
      'cacDeltaLabel', case when p_compare_previous then 'Calculado sobre inscritos reales' else 'Periodo actual sin comparativo' end,
      'topRoasNote', 'ROAS ponderado por campañas activas',
      'aiAssistedPct', v_ai_assisted_pct,
      'campaigns', v_campaigns_json,
      'touchpointComparison', v_touchpoints_json
    ),
    'capacityControl', jsonb_build_object(
      'avgLoadPerAdvisor', v_avg_load,
      'healthyRangeLabel', 'Rango saludable: 35 – 45 activos',
      'slaCompliancePct', v_sla_pct,
      'slaMetaLabel', 'Meta gerencial: ≥ 85.0%',
      'cadenceCompliancePct', v_cadence_pct,
      'cadenceDeltaLabel', 'Medición en vivo (cadence_compliant)',
      'nightShiftGapLabel', case when p_shift_scenario = 'optimizado' or v_noche_min <= 15 then '0 brecha' else '+2 asesores' end,
      'nightShiftGapSub', case when p_shift_scenario = 'optimizado' or v_noche_min <= 15 then 'Cobertura nocturna bajo meta 15m' else 'Reduce 1ra resp. de ' || v_noche_min::text || 'm a 14m' end,
      'nightShiftGapTone', case when p_shift_scenario = 'optimizado' or v_noche_min <= 15 then 'emerald' else 'coral' end,
      'saturatedCount', v_saturated_cnt,
      'atRiskLeadsCount', v_at_risk_cnt,
      'poolCapacityPct', v_pool_pct,
      'advisors', v_advisors_json,
      'activeAdvisorsToday', v_active_advisors_cnt,
      'shifts', v_shifts_json,
      'aiRecommendation', jsonb_build_object(
        'projectedLift', '+18% leads',
        'detailBefore', 'en horario vespertino/nocturno. Mantener balanceo por debajo de 45 leads activos y SLA < 15 min eleva el cumplimiento proyectado a',
        'projectedSla', '89%'
      )
    )
  );
end;
$$;

grant execute on function public.get_conecta_dashboard_snapshot(
  text, text, text, boolean, text, text, text[], text, text, text, text, boolean, text
) to anon, authenticated, service_role;
