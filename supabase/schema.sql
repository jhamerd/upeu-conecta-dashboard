-- ============================================================================
-- UPeU Conecta CRM — Schema SQL listo para Supabase + Realtime
-- Ejecutar en Supabase SQL Editor para habilitar persistencia y Realtime.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Asesores Comerciales UPeU
create table if not exists public.crm_advisors (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  full_name text not null,
  initials text not null,
  unit_label text not null,
  campus_code text not null check (campus_code in ('lima', 'juliaca', 'tarapoto')),
  active_leads integer not null default 0,
  max_leads integer not null default 45,
  avg_first_response_min numeric(5,1) not null default 12.0,
  cadence_compliance_pct numeric(5,1) not null default 85.0,
  conversion_pct numeric(5,2) not null default 10.0,
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 2. Campañas Activas y Presupuesto (ROI / ROAS)
create table if not exists public.crm_campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  origin_type text not null check (origin_type in ('pauta', 'organico')),
  funnel_code text not null,
  campus_code text,
  investment_soles numeric(12,2) not null default 0,
  leads_count integer not null default 0,
  enrolled_count integer not null default 0,
  estimated_revenue_soles numeric(14,2) not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. Metas por Campus y Convocatoria
create table if not exists public.crm_campus_goals (
  id uuid primary key default gen_random_uuid(),
  convocatoria_code text not null default '2027-I',
  campus_code text not null check (campus_code in ('lima', 'juliaca', 'tarapoto')),
  campus_name text not null,
  enrolled_target integer not null,
  closing_date date not null
);

-- 4. Leads Multi-Embudo (Sincronizados con NOA IA y Lamb Admisión)
create table if not exists public.crm_leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  funnel_code text not null check (
    funnel_code in ('pregrado_digital', 'pregrado_sedes', 'ead', 'posgrado', 'cyber_posgrado', 'eventos')
  ),
  stage_code text not null,
  stage_order smallint not null default 1,
  origin_type text not null check (origin_type in ('pauta', 'organico')),
  channel_name text not null,
  first_touch_channel text not null,
  closing_channel text,
  campus_code text not null check (campus_code in ('lima', 'juliaca', 'tarapoto')),
  faculty_code text not null check (faculty_code in ('fia', 'fcs', 'fce', 'facihed')),
  career_code text not null,
  advisor_id uuid references public.crm_advisors(id) on delete set null,
  noa_profiled boolean not null default false,
  noa_temperature text check (noa_temperature in ('caliente', 'tibio', 'frio')),
  first_response_minutes numeric(6,1),
  shift_bucket text not null check (shift_bucket in ('manana', 'tarde', 'noche')),
  is_bidirectional boolean not null default false,
  is_enrolled boolean not null default false,
  is_admitted boolean not null default false,
  exit_status text not null default 'activo' check (
    exit_status in ('activo', 'proxima_convocatoria', 'descartado')
  ),
  discard_reason text,
  days_in_stage numeric(5,2) not null default 0.5,
  campaign_id uuid references public.crm_campaigns(id) on delete set null,
  utm_campaign text,
  utm_content text
);

-- Índices para filtros en cascada de alto rendimiento
create index if not exists idx_crm_leads_filters
  on public.crm_leads (funnel_code, origin_type, utm_campaign, campus_code, faculty_code, career_code, advisor_id, created_at desc);

create index if not exists idx_crm_leads_exit_status
  on public.crm_leads (exit_status, is_enrolled);

-- Habilitar Row Level Security (RLS)
alter table public.crm_advisors enable row level security;
alter table public.crm_campaigns enable row level security;
alter table public.crm_campus_goals enable row level security;
alter table public.crm_leads enable row level security;

-- Políticas de lectura para usuarios autenticados (ajustar según roles UPeU)
create policy "Allow read crm_advisors" on public.crm_advisors for select using (true);
create policy "Allow read crm_campaigns" on public.crm_campaigns for select using (true);
create policy "Allow read crm_campus_goals" on public.crm_campus_goals for select using (true);
create policy "Allow read crm_leads" on public.crm_leads for select using (true);

-- Habilitar Supabase Realtime en tablas operativas
alter publication supabase_realtime add table public.crm_leads;
alter publication supabase_realtime add table public.crm_advisors;
alter publication supabase_realtime add table public.crm_campaigns;
