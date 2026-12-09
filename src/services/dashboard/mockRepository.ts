import {
  addDaysIso,
  diffDaysInclusive,
  formatShortHumanDate,
} from "@/lib/dateRange";
import type {
  AcademicExplorerItem,
  AcademicTabKey,
  AdvisorFilter,
  AdvisorPerformanceItem,
  AttributionComparisonItem,
  CampaignRoiItem,
  CampusFilter,
  CampusGoalItem,
  CareerFilter,
  ChannelBreakdownItem,
  DashboardFilters,
  DashboardSnapshot,
  DiscardReasonItem,
  FacultyFilter,
  FunnelDataView,
  FunnelFilter,
  OriginFilter,
  ShiftResponseBar,
  ShiftStaffingCard,
  StrategicInsight,
  WeeklyEvolutionPoint,
} from "@/types/dashboard";
import {
  UTM_CAMPAIGN_OPTIONS,
  isOrganicoOrigin,
  isPautaOrigin,
} from "./catalog";
import type { DashboardQueryOptions, IDashboardRepository } from "./types";

// ============================================================================
// Baseline UPeU Conecta CRM Datasets (14 real funnels + consolidated view)
// ============================================================================

const CONVOCATORIA_BASELINE_DAYS = 70; // Reference span for 12,840 leads

const ORIGIN_WEIGHTS: Record<OriginFilter, number> = {
  all: 1.0,
  pauta: 0.64,
  pauta_meta: 0.34,
  pauta_google: 0.17,
  pauta_tiktok: 0.13,
  organico: 0.36,
  organico_web_wa: 0.16,
  organico_eventos_qr: 0.11,
  organico_rrss: 0.06,
  organico_campo: 0.03,
};

const CAMPUS_WEIGHTS: Record<CampusFilter, number> = {
  all: 1.0,
  lima: 0.515,
  juliaca: 0.285,
  tarapoto: 0.2,
};

const FACULTY_WEIGHTS: Record<FacultyFilter, number> = {
  all: 1.0,
  fia: 0.28,
  fcs: 0.25,
  fce: 0.2,
  facihed: 0.1,
  fat: 0.04,
  epg: 0.13,
};

const CAREER_WEIGHTS: Record<CareerFilter, number> = {
  all: 1.0,
  sistemas: 0.145,
  civil: 0.075,
  arquitectura: 0.048,
  ambiental: 0.035,
  alimentos: 0.028,
  medicina: 0.132,
  enfermeria: 0.078,
  psicologia: 0.052,
  nutricion: 0.031,
  admin: 0.112,
  contabilidad: 0.068,
  marketing: 0.045,
  educacion: 0.064,
  comunicacion: 0.042,
  mba_gestion: 0.074,
  maestria_salud: 0.046,
  maestria_educacion: 0.038,
  doctorado_admin: 0.024,
};

const ADVISOR_WEIGHTS: Record<AdvisorFilter, number> = {
  all: 1.0,
  valeria: 0.19,
  carlos: 0.17,
  lucia: 0.16,
  diego: 0.13,
  sofia: 0.11,
  andres: 0.09,
  camila: 0.08,
  jorge: 0.07,
};

interface RawFunnelConfig {
  badge: string;
  desc: string;
  nextConv: number;
  discarded: number;
  pautaShare: number;
  stages: {
    name: string;
    count: number;
    days: string;
    color: string;
  }[];
}

const RAW_FUNNELS: Record<FunnelFilter, RawFunnelConfig> = {
  all: {
    badge: "5 Macro-Fases",
    desc: "Vista Consolidada homologada entre los 14 embudos activos de UPeU",
    nextConv: 892,
    discarded: 1840,
    pautaShare: 64,
    stages: [
      { name: "1. Captación / Sin gestionar", count: 12840, days: "0.2d", color: "#0F294A" },
      { name: "2. Pre-calificado NOA IA", count: 10426, days: "0.3d", color: "#7C3AED" },
      { name: "3. Gestión Comercial y Seguimiento", count: 7210, days: "4.1d", color: "#1E293B" },
      { name: "4. Pendiente Pago / Formulario Lamb", count: 2140, days: "2.8d", color: "#F59E0B" },
      { name: "5. Inscrito / Ingresante", count: 1342, days: "1.5d", color: "#10B981" },
    ],
  },
  pregrado_digital: {
    badge: "9 Etapas Pregrado Digital",
    desc: "Admisión Pregrado Pauta Digital: flujo completo hasta Lamb Admisión",
    nextConv: 518,
    discarded: 1120,
    pautaShare: 92,
    stages: [
      { name: "1. Nuevo / Sin gestionar", count: 6420, days: "0.1d", color: "#0F294A" },
      { name: "2. Pre-calificado NOA IA", count: 5264, days: "0.2d", color: "#7C3AED" },
      { name: "3. En contacto", count: 4310, days: "1.1d", color: "#1E293B" },
      { name: "4. Contactado", count: 3290, days: "1.9d", color: "#1E293B" },
      { name: "5. Propuesta enviada", count: 1840, days: "3.4d", color: "#F43F5E" },
      { name: "6. En seguimiento", count: 1290, days: "2.6d", color: "#F59E0B" },
      { name: "7. Pendiente Lamb", count: 840, days: "1.8d", color: "#F59E0B" },
      { name: "8. Inscrito", count: 590, days: "0.9d", color: "#10B981" },
      { name: "9. Ingresante", count: 524, days: "0.5d", color: "#10B981" },
    ],
  },
  pregrado_lima: {
    badge: "8 Etapas Campus Lima",
    desc: "Admisión Pregrado Campus Lima (Ñaña): atención presencial y mixta",
    nextConv: 245,
    discarded: 490,
    pautaShare: 56,
    stages: [
      { name: "1. Nuevo / Campus Lima", count: 3120, days: "0.2d", color: "#0F294A" },
      { name: "2. Pre-calificado NOA IA", count: 2496, days: "0.3d", color: "#7C3AED" },
      { name: "3. Visita / Asesoría Ñaña", count: 1870, days: "1.7d", color: "#1E293B" },
      { name: "4. Validación Documentos", count: 1180, days: "2.2d", color: "#1E293B" },
      { name: "5. Pendiente Lamb", count: 640, days: "1.5d", color: "#F59E0B" },
      { name: "6. Inscrito / Ingresante", count: 362, days: "0.8d", color: "#10B981" },
    ],
  },
  pregrado_juliaca: {
    badge: "8 Etapas Campus Juliaca",
    desc: "Admisión Pregrado Filial Juliaca: captación regional y visitas campus",
    nextConv: 142,
    discarded: 286,
    pautaShare: 48,
    stages: [
      { name: "1. Nuevo / Campus Juliaca", count: 1840, days: "0.2d", color: "#0F294A" },
      { name: "2. Pre-calificado NOA IA", count: 1454, days: "0.3d", color: "#7C3AED" },
      { name: "3. Asesoría Filial", count: 1090, days: "1.5d", color: "#1E293B" },
      { name: "4. Validación Documentos", count: 690, days: "2.1d", color: "#1E293B" },
      { name: "5. Pendiente Lamb", count: 380, days: "1.4d", color: "#F59E0B" },
      { name: "6. Inscrito / Ingresante", count: 218, days: "0.7d", color: "#10B981" },
    ],
  },
  pregrado_tarapoto: {
    badge: "8 Etapas Campus Tarapoto",
    desc: "Admisión Pregrado Filial Tarapoto: seguimiento multicanal selva",
    nextConv: 96,
    discarded: 194,
    pautaShare: 51,
    stages: [
      { name: "1. Nuevo / Campus Tarapoto", count: 1290, days: "0.2d", color: "#0F294A" },
      { name: "2. Pre-calificado NOA IA", count: 980, days: "0.4d", color: "#7C3AED" },
      { name: "3. Asesoría Filial", count: 720, days: "1.8d", color: "#1E293B" },
      { name: "4. Validación Documentos", count: 440, days: "2.3d", color: "#1E293B" },
      { name: "5. Pendiente Lamb", count: 230, days: "1.6d", color: "#F59E0B" },
      { name: "6. Inscrito / Ingresante", count: 132, days: "0.9d", color: "#10B981" },
    ],
  },
  ead: {
    badge: "7 Etapas EAD",
    desc: "Admisión Educación a Distancia: ciclo ágil de conversión digital",
    nextConv: 210,
    discarded: 490,
    pautaShare: 68,
    stages: [
      { name: "1. Nuevo EAD", count: 3370, days: "0.1d", color: "#0F294A" },
      { name: "2. Pre-calificado NOA IA", count: 2696, days: "0.2d", color: "#7C3AED" },
      { name: "3. Validación Requisitos", count: 1840, days: "1.1d", color: "#1E293B" },
      { name: "4. Link de Pago Enviado", count: 720, days: "1.4d", color: "#F59E0B" },
      { name: "5. Matriculado EAD", count: 368, days: "0.6d", color: "#10B981" },
    ],
  },
  traslado_convalidacion: {
    badge: "6 Etapas Traslados",
    desc: "Traslados Externos y Convalidación: revisión de sílabos y equivalencias",
    nextConv: 64,
    discarded: 128,
    pautaShare: 54,
    stages: [
      { name: "1. Solicitud Traslado", count: 940, days: "0.2d", color: "#0F294A" },
      { name: "2. Pre-calificado NOA IA", count: 752, days: "0.4d", color: "#7C3AED" },
      { name: "3. Envío de Sílabos", count: 510, days: "3.2d", color: "#1E293B" },
      { name: "4. Dictamen Convalidación", count: 290, days: "4.6d", color: "#F43F5E" },
      { name: "5. Pendiente Lamb", count: 175, days: "1.9d", color: "#F59E0B" },
      { name: "6. Inscrito Traslado", count: 118, days: "0.8d", color: "#10B981" },
    ],
  },
  posgrado: {
    badge: "6 Etapas Posgrado",
    desc: "Admisión Posgrado / Posgrado 2027: evaluación de CV y expediente",
    nextConv: 112,
    discarded: 196,
    pautaShare: 58,
    stages: [
      { name: "1. Nuevo Posgrado", count: 1890, days: "0.2d", color: "#0F294A" },
      { name: "2. Pre-calificado NOA IA", count: 1340, days: "0.5d", color: "#7C3AED" },
      { name: "3. Evaluación CV / Entrevista", count: 880, days: "4.1d", color: "#1E293B" },
      { name: "4. Evaluación de Expediente", count: 510, days: "5.8d", color: "#F43F5E" },
      { name: "5. Carta de Admisión", count: 340, days: "2.9d", color: "#F59E0B" },
      { name: "6. Matrícula Posgrado", count: 274, days: "1.4d", color: "#10B981" },
    ],
  },
  cyber_posgrado: {
    badge: "5 Etapas Cyber",
    desc: "Campaña Cyber Posgrado: secuencia promocional de alto ticket",
    nextConv: 144,
    discarded: 248,
    pautaShare: 74,
    stages: [
      { name: "1. Lead Captado Cyber", count: 2180, days: "0.1d", color: "#0F294A" },
      { name: "2. Promoción Activada", count: 1790, days: "0.4d", color: "#1E293B" },
      { name: "3. Noa IA Perfilando", count: 1410, days: "0.8d", color: "#7C3AED" },
      { name: "4. Entregado al Equipo Comercial", count: 820, days: "3.9d", color: "#F43F5E" },
      { name: "5. Formulario Inscripción", count: 318, days: "2.2d", color: "#10B981" },
    ],
  },
  aniversario_33: {
    badge: "5 Etapas 33 Aniv.",
    desc: "Campaña 33 Aniversario Posgrado: beneficios corporativos y matrícula anticipada",
    nextConv: 82,
    discarded: 154,
    pautaShare: 69,
    stages: [
      { name: "1. Lead 33 Aniversario", count: 1360, days: "0.1d", color: "#0F294A" },
      { name: "2. Bono Activado NOA IA", count: 1090, days: "0.3d", color: "#7C3AED" },
      { name: "3. Asesoría Ejecutiva", count: 690, days: "2.1d", color: "#1E293B" },
      { name: "4. Reserva de Vacante", count: 340, days: "1.8d", color: "#F59E0B" },
      { name: "5. Inscrito 33 Aniv.", count: 214, days: "1.0d", color: "#10B981" },
    ],
  },
  segunda_especialidad: {
    badge: "5 Etapas 2da Esp.",
    desc: "Segunda Especialidad y Diplomados: actualización profesional continua",
    nextConv: 58,
    discarded: 110,
    pautaShare: 62,
    stages: [
      { name: "1. Nuevo Especialidad", count: 1120, days: "0.2d", color: "#0F294A" },
      { name: "2. Perfilado NOA IA", count: 896, days: "0.4d", color: "#7C3AED" },
      { name: "3. Validación Título", count: 540, days: "2.0d", color: "#1E293B" },
      { name: "4. Orden de Pago", count: 270, days: "1.5d", color: "#F59E0B" },
      { name: "5. Matriculado", count: 164, days: "0.9d", color: "#10B981" },
    ],
  },
  eventos_pregrado: {
    badge: "5 Etapas Eventos Pregrado",
    desc: "Eventos Pregrado (QR, Ferias Vocacionales y Open Day UPeU)",
    nextConv: 98,
    discarded: 142,
    pautaShare: 22,
    stages: [
      { name: "1. Registro QR / Evento", count: 1460, days: "0.1d", color: "#0F294A" },
      { name: "2. Asistencia Confirmada", count: 1120, days: "0.5d", color: "#7C3AED" },
      { name: "3. Orientación Vocacional", count: 780, days: "1.4d", color: "#1E293B" },
      { name: "4. Pendiente Lamb", count: 340, days: "1.9d", color: "#F59E0B" },
      { name: "5. Inscrito Evento", count: 245, days: "1.0d", color: "#10B981" },
    ],
  },
  eventos_posgrado: {
    badge: "5 Etapas Webinars EPG",
    desc: "Eventos Posgrado: Webinars, Masterclasses y Paneles de Directores",
    nextConv: 62,
    discarded: 94,
    pautaShare: 38,
    stages: [
      { name: "1. Registro Webinar", count: 980, days: "0.1d", color: "#0F294A" },
      { name: "2. Asistente en Vivo", count: 690, days: "0.3d", color: "#7C3AED" },
      { name: "3. Diagnóstico Perfil", count: 430, days: "1.6d", color: "#1E293B" },
      { name: "4. Expediente Iniciado", count: 220, days: "2.2d", color: "#F59E0B" },
      { name: "5. Inscrito Posgrado", count: 152, days: "1.1d", color: "#10B981" },
    ],
  },
  colegios_convenios: {
    badge: "6 Etapas Colegios",
    desc: "Red de Colegios Adventistas y Convenios Institucionales UPeU",
    nextConv: 124,
    discarded: 88,
    pautaShare: 8,
    stages: [
      { name: "1. Registro Colegio / Beca", count: 1180, days: "0.2d", color: "#0F294A" },
      { name: "2. Validación Convenio", count: 1020, days: "0.6d", color: "#7C3AED" },
      { name: "3. Entrevista Padres / Postulante", count: 810, days: "2.0d", color: "#1E293B" },
      { name: "4. Asignación Beca", count: 520, days: "1.8d", color: "#1E293B" },
      { name: "5. Pendiente Lamb", count: 360, days: "1.2d", color: "#F59E0B" },
      { name: "6. Inscrito Convenio", count: 268, days: "0.6d", color: "#10B981" },
    ],
  },
  reactivacion_noa: {
    badge: "4 Etapas Reactivación IA",
    desc: "Secuencia automatizada NOA IA para leads de convocatorias previas",
    nextConv: 185,
    discarded: 310,
    pautaShare: 18,
    stages: [
      { name: "1. Base Diferida Activada", count: 1640, days: "0.1d", color: "#0F294A" },
      { name: "2. Respuesta NOA IA (WA)", count: 984, days: "0.4d", color: "#7C3AED" },
      { name: "3. Derivado a Asesor", count: 470, days: "1.9d", color: "#F59E0B" },
      { name: "4. Reactivado Inscrito", count: 188, days: "1.2d", color: "#10B981" },
    ],
  },
};

const BASE_WEEKLY: WeeklyEvolutionPoint[] = [
  { week: "Sem 1", leads: 980, enrolled: 82, enrolledScaled: 820 },
  { week: "Sem 2", leads: 1150, enrolled: 102, enrolledScaled: 1020 },
  { week: "Sem 3", leads: 1340, enrolled: 124, enrolledScaled: 1240 },
  { week: "Sem 4", leads: 1510, enrolled: 146, enrolledScaled: 1460 },
  { week: "Sem 5", leads: 1690, enrolled: 168, enrolledScaled: 1680 },
  { week: "Sem 6", leads: 1860, enrolled: 192, enrolledScaled: 1920 },
  { week: "Sem 7", leads: 2010, enrolled: 214, enrolledScaled: 2140 },
  { week: "Sem 8", leads: 2180, enrolled: 248, enrolledScaled: 2480 },
];

const BASE_ADVISORS: AdvisorPerformanceItem[] = [
  {
    id: "carlos",
    initials: "CQ",
    avatarCls: "bg-navy-exec text-white",
    name: "Carlos Quispe",
    unit: "Lima · Pregrado Digital",
    campus: "lima",
    funnels: ["all", "pregrado_digital", "pregrado_lima", "eventos_pregrado", "reactivacion_noa"],
    activeLeads: 41,
    maxLeads: 45,
    firstRespMin: 11,
    cadencePct: 92,
    conversionPct: 12.4,
    status: "optima",
  },
  {
    id: "lucia",
    initials: "LF",
    avatarCls: "bg-noa-violet text-white",
    name: "Lucía Fernández",
    unit: "Posgrado · Cyber 33 Aniv.",
    campus: "lima",
    funnels: ["all", "posgrado", "cyber_posgrado", "aniversario_33", "segunda_especialidad", "eventos_posgrado"],
    activeLeads: 56,
    maxLeads: 45,
    firstRespMin: 21,
    cadencePct: 74,
    conversionPct: 13.8,
    status: "saturado",
  },
  {
    id: "sofia",
    initials: "SR",
    avatarCls: "bg-emerald-soft text-emerald-text",
    name: "Sofía Ramos",
    unit: "EAD · Nacional",
    campus: "tarapoto",
    funnels: ["all", "ead", "traslado_convalidacion", "pregrado_digital", "posgrado", "reactivacion_noa"],
    activeLeads: 26,
    maxLeads: 45,
    firstRespMin: 7,
    cadencePct: 96,
    conversionPct: 11.2,
    status: "disponible",
  },
  {
    id: "valeria",
    initials: "VM",
    avatarCls: "bg-coral-soft text-coral-text",
    name: "Valeria Mendoza",
    unit: "Lima · Pregrado Sedes",
    campus: "lima",
    funnels: ["all", "pregrado_lima", "pregrado_digital", "eventos_pregrado", "colegios_convenios"],
    activeLeads: 61,
    maxLeads: 45,
    firstRespMin: 28,
    cadencePct: 68,
    conversionPct: 8.9,
    status: "saturado",
  },
  {
    id: "diego",
    initials: "DP",
    avatarCls: "bg-indigo-deep text-white",
    name: "Diego Paredes",
    unit: "Juliaca · Pregrado",
    campus: "juliaca",
    funnels: ["all", "pregrado_juliaca", "pregrado_digital", "eventos_pregrado", "colegios_convenios"],
    activeLeads: 37,
    maxLeads: 45,
    firstRespMin: 10,
    cadencePct: 89,
    conversionPct: 10.6,
    status: "optima",
  },
  {
    id: "andres",
    initials: "AV",
    avatarCls: "bg-navy-exec text-white",
    name: "Andrés Villalobos",
    unit: "Tarapoto · Pregrado & Campo",
    campus: "tarapoto",
    funnels: ["all", "pregrado_tarapoto", "pregrado_digital", "eventos_pregrado", "colegios_convenios"],
    activeLeads: 34,
    maxLeads: 45,
    firstRespMin: 9,
    cadencePct: 91,
    conversionPct: 10.8,
    status: "optima",
  },
  {
    id: "camila",
    initials: "CT",
    avatarCls: "bg-noa-soft text-noa-violet",
    name: "Camila Torres",
    unit: "Posgrado · Maestrías & Webinars",
    campus: "lima",
    funnels: ["all", "posgrado", "cyber_posgrado", "aniversario_33", "eventos_posgrado", "segunda_especialidad"],
    activeLeads: 39,
    maxLeads: 45,
    firstRespMin: 12,
    cadencePct: 88,
    conversionPct: 13.1,
    status: "optima",
  },
  {
    id: "jorge",
    initials: "JM",
    avatarCls: "bg-cold-soft text-cold-text",
    name: "Jorge Mamani",
    unit: "Juliaca · Traslados & EAD",
    campus: "juliaca",
    funnels: ["all", "ead", "traslado_convalidacion", "pregrado_juliaca", "reactivacion_noa"],
    activeLeads: 29,
    maxLeads: 45,
    firstRespMin: 8,
    cadencePct: 93,
    conversionPct: 11.5,
    status: "disponible",
  },
];

const BALANCED_ADVISORS: AdvisorPerformanceItem[] = BASE_ADVISORS.map((adv) => {
  if (adv.id === "carlos") {
    return { ...adv, activeLeads: 43, firstRespMin: 11, cadencePct: 92, conversionPct: 12.4, status: "optima" };
  }
  if (adv.id === "lucia") {
    return { ...adv, activeLeads: 44, firstRespMin: 13, cadencePct: 88, conversionPct: 14.2, status: "optima" };
  }
  if (adv.id === "sofia") {
    return { ...adv, activeLeads: 42, firstRespMin: 9, cadencePct: 94, conversionPct: 11.8, status: "optima" };
  }
  if (adv.id === "valeria") {
    return {
      ...adv,
      avatarCls: "bg-emerald-soft text-emerald-text",
      activeLeads: 45,
      firstRespMin: 14,
      cadencePct: 85,
      conversionPct: 10.4,
      status: "optima",
    };
  }
  if (adv.id === "diego") {
    return { ...adv, activeLeads: 43, firstRespMin: 11, cadencePct: 89, conversionPct: 10.9, status: "optima" };
  }
  return { ...adv, activeLeads: Math.min(44, adv.activeLeads + 4), status: "optima" };
});

const BASE_CAMPAIGNS: CampaignRoiItem[] = [
  {
    id: "camp-pregrado-meta",
    name: "Admisión Pregrado 2027 · Meta Lead + WA",
    origin: "pauta",
    funnel: "pregrado_digital",
    investmentSoles: 62400,
    cplSoles: 14.2,
    cacSoles: 128,
    enrolled: 488,
    roas: 5.8,
    tone: "emerald",
  },
  {
    id: "camp-posgrado-google",
    name: "Google Search · Posgrado Maestrías & MBA",
    origin: "pauta",
    funnel: "posgrado",
    investmentSoles: 38200,
    cplSoles: 24.8,
    cacSoles: 165,
    enrolled: 231,
    roas: 9.2,
    tone: "emerald",
  },
  {
    id: "camp-cyber-33",
    name: "Cyber & 33 Aniversario Posgrado · Multi-Red",
    origin: "pauta",
    funnel: "cyber_posgrado",
    investmentSoles: 26900,
    cplSoles: 18.5,
    cacSoles: 142,
    enrolled: 189,
    roas: 7.4,
    tone: "noa",
  },
  {
    id: "camp-tiktok-ead",
    name: "TikTok Ads · Descubrimiento Pregrado & EAD",
    origin: "pauta",
    funnel: "ead",
    investmentSoles: 21000,
    cplSoles: 11.4,
    cacSoles: 218,
    enrolled: 96,
    roas: 3.1,
    tone: "amber",
  },
];

const BASE_CHANNELS: ChannelBreakdownItem[] = [
  {
    id: "eventos-qr",
    name: "Eventos / QR Presencial",
    origin: "organico",
    subchannelKey: "organico_eventos_qr",
    leads: 1460,
    conversionPct: 16.8,
    barWidthPct: 84,
    color: "#10B981",
    textTone: "emerald",
  },
  {
    id: "web-wa",
    name: "Web Orgánica & WhatsApp Directo",
    origin: "organico",
    subchannelKey: "organico_web_wa",
    leads: 2042,
    conversionPct: 13.9,
    barWidthPct: 70,
    color: "#10B981",
    textTone: "emerald",
  },
  {
    id: "google-search",
    name: "Google Search Ads",
    origin: "pauta",
    subchannelKey: "pauta_google",
    leads: 2190,
    conversionPct: 12.4,
    barWidthPct: 62,
    color: "#0F294A",
    textTone: "navy",
  },
  {
    id: "meta-ads",
    name: "Meta Ads (Lead + WhatsApp)",
    origin: "pauta",
    subchannelKey: "pauta_meta",
    leads: 4380,
    conversionPct: 8.6,
    barWidthPct: 43,
    color: "#0F294A",
    textTone: "navy",
  },
  {
    id: "rrss-organico",
    name: "Redes Sociales (FB / IG / TK / LI / YT)",
    origin: "organico",
    subchannelKey: "organico_rrss",
    leads: 1120,
    conversionPct: 7.4,
    barWidthPct: 37,
    color: "#7C3AED",
    textTone: "noa",
  },
  {
    id: "tiktok-ads",
    name: "TikTok Ads",
    origin: "pauta",
    subchannelKey: "pauta_tiktok",
    leads: 1648,
    conversionPct: 5.1,
    barWidthPct: 26,
    color: "#F59E0B",
    textTone: "amber",
  },
];

const BASE_TOUCHPOINTS: AttributionComparisonItem[] = [
  {
    id: "tp-meta-tk",
    channel: "Meta / TikTok Ads",
    firstTouchPct: 54,
    closingPct: 31,
    closingColor: "emerald",
  },
  {
    id: "tp-google",
    channel: "Google Search Ads",
    firstTouchPct: 18,
    closingPct: 26,
    closingColor: "emerald",
  },
  {
    id: "tp-wa-noa",
    channel: "WhatsApp Directo + NOA IA",
    firstTouchPct: 14,
    closingPct: 29,
    closingColor: "noa",
  },
  {
    id: "tp-eventos",
    channel: "Eventos QR & Campo",
    firstTouchPct: 14,
    closingPct: 14,
    closingColor: "emerald",
  },
];

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

/**
 * Deterministic temporal scale factor derived from the exact number of days in [dateFrom, dateTo].
 */
function computeDateScale(filters: DashboardFilters): {
  daysCount: number;
  dateFactor: number;
} {
  const daysCount = diffDaysInclusive(filters.dateFrom, filters.dateTo);
  if (filters.datePreset === "convocatoria") {
    return { daysCount, dateFactor: 1.0 };
  }
  // Slight non-linear recency boost (recent days have higher daily velocity near closing)
  const rawRatio = daysCount / CONVOCATORIA_BASELINE_DAYS;
  const velocityBoost = daysCount <= 2 ? 1.45 : daysCount <= 7 ? 1.28 : daysCount <= 31 ? 1.12 : 1.0;
  return {
    daysCount,
    dateFactor: clamp(rawRatio * velocityBoost, 0.018, 1.35),
  };
}

function computeSecondaryScale(filters: DashboardFilters, dateFactor: number): number {
  const selectedCampaignMetas =
    filters.campaigns.length > 0
      ? UTM_CAMPAIGN_OPTIONS.filter((c) =>
          filters.campaigns.includes(c.utmCampaign)
        )
      : [];

  // When specific utm_campaign pautas are chosen, use their combined pauta share
  // directly (avoiding double-multiplying with parent origin weight)
  const originOrCampaignFactor =
    selectedCampaignMetas.length > 0
      ? clamp(
          selectedCampaignMetas.reduce((acc, c) => acc + c.weight, 0) * 0.64,
          0.03,
          0.64
        )
      : ORIGIN_WEIGHTS[filters.origin] ?? 1.0;

  const campusFactor = CAMPUS_WEIGHTS[filters.campus] ?? 1.0;
  const academicFactor =
    filters.career !== "all"
      ? CAREER_WEIGHTS[filters.career] ?? 0.1
      : FACULTY_WEIGHTS[filters.faculty] ?? 1.0;
  const advisorFactor = ADVISOR_WEIGHTS[filters.advisor] ?? 1.0;

  return (
    dateFactor *
    originOrCampaignFactor *
    campusFactor *
    academicFactor *
    advisorFactor
  );
}

function buildDynamicEvolutionSeries(
  filters: DashboardFilters,
  daysCount: number,
  totalLeads: number,
  enrolledCount: number,
  isExactDefault: boolean
): {
  title: string;
  subtitle: string;
  points: WeeklyEvolutionPoint[];
} {
  if (isExactDefault) {
    return {
      title: "Evolución Semanal: Leads vs. Inscritos",
      subtitle: "Tendencia de aceleración durante las últimas 8 semanas de convocatoria",
      points: BASE_WEEKLY,
    };
  }

  // Single day (Hoy / Ayer / 1-day custom): hourly buckets 08h – 22h
  if (daysCount === 1) {
    const slots = ["08h", "10h", "12h", "14h", "16h", "18h", "20h", "22h"];
    const weights = [0.06, 0.1, 0.12, 0.13, 0.18, 0.19, 0.14, 0.08];
    const points = slots.map((label, idx) => {
      const leads = Math.max(1, Math.round(totalLeads * weights[idx]));
      const enrolled = Math.max(0, Math.round(enrolledCount * weights[idx]));
      return { week: label, leads, enrolled, enrolledScaled: enrolled * 10 };
    });
    return {
      title: "Evolución por Hora: Leads vs. Inscritos",
      subtitle: `Distribución intradía (UTC-5) para el ${formatShortHumanDate(filters.dateFrom, true)}`,
      points,
    };
  }

  // 2 to 14 days: daily buckets across exact selected range
  if (daysCount <= 14) {
    const count = Math.min(daysCount, 10);
    const step = daysCount / count;
    const points: WeeklyEvolutionPoint[] = [];
    for (let i = 0; i < count; i++) {
      const dayIso = addDaysIso(filters.dateFrom, Math.floor(i * step));
      const wave = 0.78 + ((i * 7 + daysCount) % 5) * 0.11;
      const baseLeads = totalLeads / count;
      const baseEnr = enrolledCount / count;
      const leads = Math.max(1, Math.round(baseLeads * wave));
      const enrolled = Math.max(0, Math.round(baseEnr * wave));
      points.push({
        week: formatShortHumanDate(dayIso, false),
        leads,
        enrolled,
        enrolledScaled: enrolled * 10,
      });
    }
    return {
      title: "Evolución Diaria: Leads vs. Inscritos",
      subtitle: `Comportamiento diario del ${formatShortHumanDate(filters.dateFrom, false)} al ${formatShortHumanDate(filters.dateTo, true)} (${daysCount} días)`,
      points,
    };
  }

  // > 14 days: 8 weekly buckets scaled to selected date span
  const weeklyScale = totalLeads / 12840;
  const enrolledScale = enrolledCount / 1342;
  const points = BASE_WEEKLY.map((pt) => {
    const leads = Math.max(2, Math.round(pt.leads * weeklyScale));
    const enrolled = Math.max(1, Math.round(pt.enrolled * enrolledScale));
    return {
      week: pt.week,
      leads,
      enrolled,
      enrolledScaled: enrolled * 10,
    };
  });

  return {
    title: "Evolución Semanal: Leads vs. Inscritos",
    subtitle: `Tendencia acumulada del ${formatShortHumanDate(filters.dateFrom, false)} al ${formatShortHumanDate(filters.dateTo, true)} (${daysCount} días)`,
    points,
  };
}

export class MockDashboardRepository implements IDashboardRepository {
  readonly sourceName = "mock" as const;

  async getSnapshot(
    filters: DashboardFilters,
    options: DashboardQueryOptions
  ): Promise<DashboardSnapshot> {
    const rawFunnel = RAW_FUNNELS[filters.funnel] ?? RAW_FUNNELS.all;
    const { daysCount, dateFactor } = computeDateScale(filters);
    const secondaryScale = computeSecondaryScale(filters, dateFactor);

    const selectedCampaignMetas =
      filters.campaigns.length > 0
        ? UTM_CAMPAIGN_OPTIONS.filter((c) =>
            filters.campaigns.includes(c.utmCampaign)
          )
        : [];
    const hasCampaignFilter = selectedCampaignMetas.length > 0;

    const isExactDefault =
      filters.datePreset === "convocatoria" &&
      filters.funnel === "all" &&
      filters.origin === "all" &&
      !hasCampaignFilter &&
      filters.campus === "all" &&
      filters.faculty === "all" &&
      filters.career === "all" &&
      filters.advisor === "all";

    // Funnel stages scaled cleanly by date range + cascading filters
    const stages = rawFunnel.stages.map((st, idx) => {
      const scaledCount = isExactDefault
        ? st.count
        : Math.max(1, Math.round(st.count * secondaryScale));
      return {
        id: `${filters.funnel}-stage-${idx + 1}`,
        name: st.name,
        count: scaledCount,
        days: st.days,
        color: st.color,
        pctNumeric: 100,
        pct: "100%",
        stepConversionPct: 100,
      };
    });

    for (let i = 1; i < stages.length; i++) {
      if (stages[i].count > stages[i - 1].count) {
        stages[i].count = Math.max(1, Math.floor(stages[i - 1].count * 0.85));
      }
      const pctOfTop = round1((stages[i].count / stages[0].count) * 100);
      const stepConv = round1((stages[i].count / stages[i - 1].count) * 100);
      stages[i].pctNumeric = pctOfTop;
      stages[i].pct = `${pctOfTop.toFixed(1)}%`;
      stages[i].stepConversionPct = stepConv;
    }

    const totalLeads = stages[0].count;
    const enrolledCount = stages[stages.length - 1].count;
    const admittedCount = isExactDefault
      ? 1190
      : Math.max(1, Math.round(enrolledCount * 0.887));

    // Pauta vs Orgánico share
    let pautaSharePct = rawFunnel.pautaShare;
    if (hasCampaignFilter || isPautaOrigin(filters.origin)) pautaSharePct = 100;
    else if (isOrganicoOrigin(filters.origin)) pautaSharePct = 0;
    const organicoSharePct = 100 - pautaSharePct;

    const pautaLeads = Math.round((totalLeads * pautaSharePct) / 100);
    const organicoLeads = Math.max(0, totalLeads - pautaLeads);

    // NOA IA metrics
    const noaStage = stages[1];
    const noaProfiledPct = isExactDefault
      ? 81.2
      : clamp(round1((noaStage.count / totalLeads) * 100), 58, 94);
    const noaHotPct = isOrganicoOrigin(filters.origin)
      ? 46
      : filters.funnel === "posgrado" || filters.funnel === "cyber_posgrado"
      ? 44
      : 39;
    const noaWarmPct = isOrganicoOrigin(filters.origin) ? 37 : 40;
    const noaColdPct = 100 - noaHotPct - noaWarmPct;

    // Critical queue scales with date span & rebalance state
    const criticalQueueCount = isExactDefault
      ? 128
      : Math.max(
          2,
          Math.round(
            128 *
              clamp(totalLeads / 12840, 0.06, 1.25) *
              (options.rebalanced ? 0.55 : 1)
          )
        );
    const criticalOver15mCount = isExactDefault
      ? 64
      : Math.max(
          1,
          Math.round(
            criticalQueueCount * (options.shiftScenario === "optimizado" ? 0.32 : 0.5)
          )
        );

    // Contactability
    const dateRecencyBoost = daysCount <= 2 ? 1.8 : daysCount <= 7 ? 0.9 : 0;
    const contactabilityPct = isExactDefault
      ? 73.8
      : clamp(
          round1(
            73.8 +
              dateRecencyBoost +
              (isOrganicoOrigin(filters.origin)
                ? 4.8
                : isPautaOrigin(filters.origin)
                ? -1.9
                : 0) +
              (options.rebalanced ? 2.4 : 0)
          ),
          55,
          94
        );
    const bidirectionalLeads = isExactDefault
      ? 9476
      : Math.round((totalLeads * contactabilityPct) / 100);

    const finalConversionPct = isExactDefault
      ? 10.4
      : round1((enrolledCount / Math.max(1, totalLeads)) * 100);

    // Advisor list (shows core 5 in exact default view, or matching filtered advisors)
    const advisorSource = options.rebalanced ? BALANCED_ADVISORS : BASE_ADVISORS;
    const filteredAdvisors = isExactDefault
      ? advisorSource.slice(0, 5)
      : advisorSource.filter((adv) => {
          if (filters.advisor !== "all") return adv.id === filters.advisor;
          const matchCampus = filters.campus === "all" || adv.campus === filters.campus;
          const matchFunnel = filters.funnel === "all" || adv.funnels.includes(filters.funnel);
          return matchCampus && matchFunnel;
        });
    const activeAdvisorsList =
      filteredAdvisors.length > 0 ? filteredAdvisors : advisorSource.slice(0, 5);

    const totalActiveLeadsPool = activeAdvisorsList.reduce(
      (acc, a) => acc + a.activeLeads,
      0
    );
    const totalMaxPool = activeAdvisorsList.reduce((acc, a) => acc + a.maxLeads, 0);
    const saturatedAdvisorsCount = activeAdvisorsList.filter(
      (a) => a.activeLeads > a.maxLeads
    ).length;
    const teamSaturationPct =
      isExactDefault && !options.rebalanced
        ? 78
        : clamp(
            Math.round((totalActiveLeadsPool / Math.max(1, totalMaxPool)) * 100),
            42,
            100
          );

    const teamStatusLabel =
      teamSaturationPct > 88
        ? `Alerta ${teamSaturationPct}%`
        : teamSaturationPct >= 82
        ? `Alto ${teamSaturationPct}%`
        : `Óptimo ${teamSaturationPct}%`;

    // Goal Progress by Campus
    const funnelGoalRatio = totalLeads / Math.max(1, 12840 * dateFactor);
    const campusSeeds: CampusGoalItem[] = [
      {
        id: "lima",
        name: "Campus Lima (Ñaña)",
        current: isExactDefault
          ? 701
          : Math.max(1, Math.round(701 * dateFactor * clamp(funnelGoalRatio, 0.15, 1.15))),
        target: isExactDefault ? 900 : Math.max(5, Math.round(900 * dateFactor)),
        pct: 78,
        tone: "emerald",
      },
      {
        id: "juliaca",
        name: "Campus Juliaca",
        current: isExactDefault
          ? 399
          : Math.max(1, Math.round(399 * dateFactor * clamp(funnelGoalRatio, 0.15, 1.15))),
        target: isExactDefault ? 550 : Math.max(5, Math.round(550 * dateFactor)),
        pct: 73,
        tone: "navy",
      },
      {
        id: "tarapoto",
        name: "Campus Tarapoto",
        current: isExactDefault
          ? 242
          : Math.max(1, Math.round(242 * dateFactor * clamp(funnelGoalRatio, 0.15, 1.15))),
        target: isExactDefault ? 350 : Math.max(5, Math.round(350 * dateFactor)),
        pct: 69,
        tone: "amber",
      },
    ];
    const campusRaw: CampusGoalItem[] = campusSeeds
      .filter((c) => filters.campus === "all" || c.id === filters.campus)
      .map((c) => ({
        ...c,
        pct: isExactDefault
          ? c.pct
          : clamp(Math.round((c.current / Math.max(1, c.target)) * 100), 1, 115),
      }));

    const globalCurrent = isExactDefault
      ? 1342
      : campusRaw.reduce((acc, c) => acc + c.current, 0);
    const globalTarget = isExactDefault
      ? 1800
      : campusRaw.reduce((acc, c) => acc + c.target, 0);
    const globalPct = isExactDefault
      ? 74
      : clamp(Math.round((globalCurrent / Math.max(1, globalTarget)) * 100), 1, 115);

    // Dynamic evolution series (hourly / daily / weekly based on selected date span)
    const evolution = buildDynamicEvolutionSeries(
      filters,
      daysCount,
      totalLeads,
      enrolledCount,
      isExactDefault
    );

    // Discard reasons
    const totalDiscards = isExactDefault
      ? 1840
      : Math.max(3, Math.round(rawFunnel.discarded * secondaryScale));
    const discardSpecs: Omit<DiscardReasonItem, "count">[] = [
      { id: "d1", rank: 1, label: "1. Factor económico / pensión", pct: 34, barWidthPct: 85, tone: "coral" },
      { id: "d2", rank: 2, label: "2. No contesta tras 3 intentos", pct: 28, barWidthPct: 70, tone: "coral-soft" },
      { id: "d3", rank: 3, label: "3. Horarios / modalidad", pct: 19, barWidthPct: 48, tone: "amber" },
      { id: "d4", rank: 4, label: "4. Eligió otra universidad", pct: 12, barWidthPct: 30, tone: "indigo" },
      { id: "d5", rank: 5, label: "5. Posterga próxima convocatoria", pct: 7, barWidthPct: 18, tone: "slate" },
    ];
    const discardItems: DiscardReasonItem[] = discardSpecs.map((d) => ({
      ...d,
      count: Math.round((totalDiscards * d.pct) / 100),
    }));

    // Channel Attribution (supports parent origin, specific subchannel, and utm_campaign platforms!)
    const weeklyScale = totalLeads / 12840;
    const selectedPlatformOrigins = new Set(
      selectedCampaignMetas.map((c) => c.originKey)
    );
    const filteredChannels = BASE_CHANNELS.filter((ch) => {
      if (hasCampaignFilter) {
        return selectedPlatformOrigins.has(
          ch.subchannelKey as "pauta_meta" | "pauta_google" | "pauta_tiktok"
        );
      }
      if (filters.origin === "all") return true;
      if (filters.origin === "pauta") return ch.origin === "pauta";
      if (filters.origin === "organico") return ch.origin === "organico";
      return ch.subchannelKey === filters.origin;
    }).map((ch) => ({
      ...ch,
      leads: isExactDefault ? ch.leads : Math.max(1, Math.round(ch.leads * weeklyScale)),
    }));
    const finalChannels = filteredChannels.length > 0 ? filteredChannels : BASE_CHANNELS;

    // Shift Response Bars react to shift scenario, campus AND date span recency
    const shiftBase =
      options.shiftScenario === "optimizado"
        ? { manana: 11, tarde: 14, noche: 14 }
        : { manana: 11, tarde: 24, noche: 36 };
    const dateRespDelta =
      filters.datePreset === "hoy"
        ? -2
        : filters.datePreset === "ayer"
        ? 1
        : daysCount <= 7
        ? -1
        : 0;
    const campusRespOffset =
      filters.campus === "tarapoto" ? -2 : filters.campus === "juliaca" ? -1 : 0;

    const mananaMin = Math.max(6, shiftBase.manana + campusRespOffset + dateRespDelta);
    const tardeMin = Math.max(9, shiftBase.tarde + campusRespOffset + dateRespDelta);
    const nocheMin = Math.max(10, shiftBase.noche + campusRespOffset + dateRespDelta);

    const shiftBars: ShiftResponseBar[] = [
      {
        id: "manana",
        label: "Mañana",
        hours: "08–13h",
        minutes: mananaMin,
        targetMinutes: 15,
        color: mananaMin <= 15 ? "#10B981" : "#F59E0B",
        textColor: mananaMin <= 15 ? "#065F46" : "#92400E",
      },
      {
        id: "tarde",
        label: "Tarde",
        hours: "13–18h",
        minutes: tardeMin,
        targetMinutes: 15,
        color: tardeMin <= 15 ? "#10B981" : "#F59E0B",
        textColor: tardeMin <= 15 ? "#065F46" : "#92400E",
      },
      {
        id: "noche",
        label: "Noche",
        hours: "18–22h",
        minutes: nocheMin,
        targetMinutes: 15,
        color: nocheMin <= 15 ? "#10B981" : "#F43F5E",
        textColor: nocheMin <= 15 ? "#065F46" : "#9F1239",
      },
    ];

    // Academic Explorer
    const academicScale = isExactDefault ? 1 : clamp(weeklyScale, 0.04, 1.2);
    const scaleAcad = (items: AcademicExplorerItem[]): AcademicExplorerItem[] =>
      items.map((item) => {
        if (isExactDefault) return item;
        const pauta = isOrganicoOrigin(filters.origin)
          ? 0
          : Math.max(1, Math.round(item.pauta * academicScale));
        const organico =
          hasCampaignFilter || isPautaOrigin(filters.origin)
            ? 0
            : Math.max(1, Math.round(item.organico * academicScale));
        const enrolled = Math.max(
          1,
          Math.round(((pauta + organico) * item.conversionPct) / 100)
        );
        return { ...item, pauta, organico, enrolled };
      });

    const academicExplorer: Record<AcademicTabKey, AcademicExplorerItem[]> = {
      campus: scaleAcad(
        [
          { id: "lima", title: "Campus Lima (Ñaña)", pauta: 4320, organico: 2290, conversionPct: 10.6, enrolled: 701 },
          { id: "juliaca", title: "Campus Juliaca", pauta: 2280, organico: 1380, conversionPct: 10.9, enrolled: 399 },
          { id: "tarapoto", title: "Campus Tarapoto", pauta: 1618, organico: 952, conversionPct: 9.4, enrolled: 242 },
        ].filter((c) => filters.campus === "all" || c.id === filters.campus)
      ),
      facultad: scaleAcad(
        [
          { id: "fia", title: "FIA — Ing. y Arquitectura", pauta: 2810, organico: 1490, conversionPct: 11.2, enrolled: 482 },
          { id: "fcs", title: "FCS — Ciencias de la Salud", pauta: 2440, organico: 1360, conversionPct: 10.8, enrolled: 410 },
          { id: "fce", title: "FCE — Ciencias Empresariales", pauta: 1920, organico: 1120, conversionPct: 9.9, enrolled: 301 },
        ].filter((f) => filters.faculty === "all" || f.id === filters.faculty)
      ),
      carrera: scaleAcad(
        [
          { id: "sistemas", title: "Ing. de Sistemas (Lima / EAD)", pauta: 1480, organico: 820, conversionPct: 12.1, enrolled: 278 },
          { id: "medicina", title: "Medicina Humana (Lima)", pauta: 1210, organico: 740, conversionPct: 11.8, enrolled: 230 },
          { id: "mba_gestion", title: "MBA / Posgrado Gestión", pauta: 760, organico: 590, conversionPct: 14.6, enrolled: 197 },
        ].filter((c) => filters.career === "all" || c.id === filters.career)
      ),
    };

    // ROI & Campaigns — reflects exact selected utm_campaign pautas when active
    const campaignsToShow: CampaignRoiItem[] = hasCampaignFilter
      ? selectedCampaignMetas.map((c) => {
          const factor = clamp(dateFactor, 0.04, 1.2);
          const tone: CampaignRoiItem["tone"] =
            c.roas >= 7 ? "noa" : c.roas >= 5 ? "emerald" : "amber";
          return {
            id: c.utmCampaign,
            name: `${c.label} (${c.utmCampaign})`,
            origin: "pauta",
            funnel: c.funnel,
            investmentSoles: Math.max(350, Math.round(c.investmentSoles * factor)),
            cplSoles: c.cplSoles,
            cacSoles: c.cacSoles,
            enrolled: Math.max(1, Math.round(c.enrolled * factor)),
            roas: c.roas,
            tone,
          };
        })
      : (
          BASE_CAMPAIGNS.filter((c) => {
            if (filters.funnel !== "all" && c.funnel !== filters.funnel) return false;
            if (isOrganicoOrigin(filters.origin)) return false;
            return true;
          }).length > 0
            ? BASE_CAMPAIGNS.filter((c) => {
                if (filters.funnel !== "all" && c.funnel !== filters.funnel) return false;
                if (isOrganicoOrigin(filters.origin)) return false;
                return true;
              })
            : BASE_CAMPAIGNS
        ).map((c) => {
          if (isExactDefault) return c;
          const factor = clamp(secondaryScale, 0.03, 1.2);
          return {
            ...c,
            investmentSoles: Math.max(450, Math.round(c.investmentSoles * factor)),
            enrolled: Math.max(1, Math.round(c.enrolled * factor)),
          };
        });

    const totalInvestmentSoles = isExactDefault
      ? 148500
      : campaignsToShow.reduce((acc, c) => acc + c.investmentSoles, 0);
    const totalCampEnrolled = campaignsToShow.reduce((acc, c) => acc + c.enrolled, 0);
    const estimatedReturnSoles = isExactDefault
      ? 950400
      : Math.round(
          campaignsToShow.reduce((acc, c) => acc + c.investmentSoles * c.roas, 0)
        );
    const globalRoas = isExactDefault
      ? 6.4
      : round1(estimatedReturnSoles / Math.max(1, totalInvestmentSoles));
    const avgCacSoles = isExactDefault
      ? 110.65
      : Math.round((totalInvestmentSoles / Math.max(1, totalCampEnrolled)) * 100) / 100;

    // Shift Planner scenarios
    const shiftsActual: ShiftStaffingCard[] = [
      {
        id: "shift-m",
        name: "Turno Mañana (08–13h)",
        advisorsAssigned: 6,
        advisorsRequired: 6,
        status: "Óptimo",
        pillTone: "emerald",
        barTone: "emerald",
        utilizationPct: 82,
        avgRespMin: mananaMin,
      },
      {
        id: "shift-t",
        name: "Turno Tarde (13–18h)",
        advisorsAssigned: 5,
        advisorsRequired: 6,
        status: "+1 sugerido",
        pillTone: "amber",
        barTone: "amber",
        utilizationPct: 94,
        avgRespMin: tardeMin,
      },
      {
        id: "shift-n",
        name: "Turno Noche (18–22h)",
        advisorsAssigned: 3,
        advisorsRequired: 5,
        status: "Crítico (+2 req.)",
        pillTone: "coral",
        barTone: "coral",
        utilizationPct: 100,
        avgRespMin: nocheMin,
      },
    ];

    const shiftsOptimizado: ShiftStaffingCard[] = [
      {
        id: "shift-m",
        name: "Turno Mañana (08–13h)",
        advisorsAssigned: 6,
        advisorsRequired: 6,
        status: "Óptimo",
        pillTone: "emerald",
        barTone: "emerald",
        utilizationPct: 82,
        avgRespMin: 11,
      },
      {
        id: "shift-t",
        name: "Turno Tarde (13–18h)",
        advisorsAssigned: 6,
        advisorsRequired: 6,
        status: "Balanceado",
        pillTone: "emerald",
        barTone: "emerald",
        utilizationPct: 79,
        avgRespMin: 14,
      },
      {
        id: "shift-n",
        name: "Turno Noche (18–22h)",
        advisorsAssigned: 5,
        advisorsRequired: 5,
        status: "Meta Cumplida",
        pillTone: "emerald",
        barTone: "emerald",
        utilizationPct: 84,
        avgRespMin: 14,
      },
    ];

    const isOpt = options.shiftScenario === "optimizado";
    const avgLoadPerAdvisor = round1(
      totalActiveLeadsPool / Math.max(1, activeAdvisorsList.length)
    );
    const atRiskLeadsCount = activeAdvisorsList.reduce(
      (acc, a) => acc + Math.max(0, a.activeLeads - a.maxLeads),
      0
    );

    const insights: StrategicInsight[] = [
      {
        id: "ins-cap",
        category: "Capacidad",
        icon: "schedule",
        tone: "amber",
        textParts: [
          { text: "Horas pico de saturación entre " },
          { text: "16:00 y 20:00", bold: true },
          { text: ": el tiempo de respuesta sube a " },
          { text: isOpt ? "14 min" : `${nocheMin + 2} min`, bold: true },
          {
            text: isOpt
              ? " con el refuerzo nocturno activo, logrando cumplir el SLA de 15 min."
              : " en el corte seleccionado; se sugiere reforzar turno tarde.",
          },
        ],
      },
      {
        id: "ins-channel",
        category: "Rendimiento de Canal",
        icon: "trending_up",
        tone: "emerald",
        textParts: [
          { text: "Pauta Digital aporta " },
          { text: `${pautaSharePct}%`, bold: true },
          { text: ` de leads (${daysCount} ${daysCount === 1 ? "día" : "días"}), pero ` },
          { text: "Orgánico Web y Eventos", bold: true },
          { text: " convierten " },
          { text: "2.1x más", bold: true },
          { text: " hacia Inscrito." },
        ],
      },
      {
        id: "ins-bottleneck",
        category: "Cuello de Botella",
        icon: "warning",
        tone: "coral",
        textParts: [
          { text: "En " },
          {
            text:
              filters.funnel === "all"
                ? "Campañas Cyber Posgrado"
                : rawFunnel.badge,
            bold: true,
          },
          { text: ", " },
          { text: "42%", bold: true },
          {
            text: " de leads perfilados por NOA IA se detienen antes de completar Formulario de Inscripción.",
          },
        ],
      },
    ];

    const funnelView: FunnelDataView = {
      key: filters.funnel,
      badge: rawFunnel.badge,
      desc: rawFunnel.desc,
      nextConv: isExactDefault
        ? rawFunnel.nextConv
        : Math.max(1, Math.round(rawFunnel.nextConv * secondaryScale)),
      discarded: totalDiscards,
      stages,
    };

    const leadsDeltaLabel = !filters.comparePrevious
      ? "Sin comparativo"
      : daysCount === 1
      ? "+9.8%"
      : daysCount <= 7
      ? "+11.6%"
      : "+14.2%";

    return {
      source: "mock",
      lastUpdatedIso: new Date().toISOString(),
      selectedDaysCount: daysCount,
      evolutionTitle: evolution.title,
      evolutionSubtitle: evolution.subtitle,
      filters,
      kpis: {
        totalLeads,
        totalLeadsDelta: leadsDeltaLabel,
        pautaSharePct,
        organicoSharePct,
        leadsSparkline: [
          { label: "P1", value: Math.round(totalLeads * 0.42) },
          { label: "P2", value: Math.round(totalLeads * 0.51) },
          { label: "P3", value: Math.round(totalLeads * 0.59) },
          { label: "P4", value: Math.round(totalLeads * 0.67) },
          { label: "P5", value: Math.round(totalLeads * 0.78) },
          { label: "P6", value: Math.round(totalLeads * 0.91) },
          { label: "P7", value: totalLeads },
        ],

        noaProfiledPct,
        noaProfiledDelta: filters.comparePrevious ? "+8.4%" : "Activo",
        noaHotPct,
        noaWarmPct,
        noaColdPct,
        noaSparkline: [
          { label: "P1", value: 68 },
          { label: "P2", value: 71 },
          { label: "P3", value: 74 },
          { label: "P4", value: 76 },
          { label: "P5", value: 78 },
          { label: "P6", value: 80 },
          { label: "P7", value: noaProfiledPct },
        ],

        criticalQueueCount,
        criticalOver15mCount,
        criticalSparkline: [
          { label: "08h", value: Math.round(criticalQueueCount * 0.45) },
          { label: "10h", value: Math.round(criticalQueueCount * 0.52) },
          { label: "12h", value: Math.round(criticalQueueCount * 0.48) },
          { label: "14h", value: Math.round(criticalQueueCount * 0.66) },
          { label: "16h", value: Math.round(criticalQueueCount * 0.82) },
          { label: "18h", value: Math.round(criticalQueueCount * 0.92) },
          { label: "20h", value: criticalQueueCount },
        ],

        contactabilityPct,
        contactabilityDelta: filters.comparePrevious ? "+3.9%" : "Actual",
        bidirectionalLeads,
        contactabilitySparkline: [
          { label: "P1", value: 66 },
          { label: "P2", value: 68 },
          { label: "P3", value: 69 },
          { label: "P4", value: 71 },
          { label: "P5", value: 72 },
          { label: "P6", value: 73 },
          { label: "P7", value: contactabilityPct },
        ],

        finalConversionPct,
        finalConversionDelta: filters.comparePrevious ? "+1.4 pp" : "Lamb",
        enrolledCount,
        admittedCount,
        conversionSparkline: [
          { label: "P1", value: 7.8 },
          { label: "P2", value: 8.2 },
          { label: "P3", value: 8.9 },
          { label: "P4", value: 9.4 },
          { label: "P5", value: 9.8 },
          { label: "P6", value: 10.1 },
          { label: "P7", value: finalConversionPct },
        ],

        teamSaturationPct,
        teamStatusLabel,
        saturatedAdvisorsCount,
      },
      goalProgress: {
        daysRemaining: 18,
        globalCurrent,
        globalTarget,
        globalPct,
        campuses: campusRaw,
      },
      insights,
      weeklyEvolution: evolution.points,
      discardReasons: {
        totalDiscards,
        items: discardItems,
      },
      funnel: funnelView,
      channelAttribution: {
        totalLeads,
        pautaLeads,
        pautaSharePct,
        pautaConversionPct: 8.2,
        organicoLeads,
        organicoSharePct,
        organicoConversionPct: 14.3,
        channels: finalChannels,
      },
      shiftResponse: {
        targetMinutes: 15,
        bars: shiftBars,
        leftFooterNote: `Turno Mañana cumple SLA (-${Math.max(1, 15 - mananaMin)} min)`,
        rightFooterAlert:
          nocheMin <= 15
            ? `Turno Noche bajo meta SLA (${nocheMin} min)`
            : "Turno Noche requiere +2 asesores",
      },
      advisorRanking: activeAdvisorsList,
      academicExplorer,
      roiAndAttribution: {
        globalRoas,
        estimatedReturnSoles,
        totalInvestmentSoles,
        investmentMixLabel: "Meta 52% · Google 31% · TikTok 17%",
        avgCacSoles,
        cacDeltaLabel: filters.comparePrevious
          ? "-12.4% vs. periodo anterior"
          : "Periodo actual sin comparativo",
        topRoasNote: "Posgrado lidera con 9.2x retorno",
        aiAssistedPct: 38.4,
        campaigns: campaignsToShow,
        touchpointComparison: BASE_TOUCHPOINTS,
      },
      capacityControl: {
        avgLoadPerAdvisor:
          isExactDefault && !options.rebalanced ? 44.2 : avgLoadPerAdvisor,
        healthyRangeLabel: "Rango saludable: 35 – 45 activos",
        slaCompliancePct: isOpt ? 89.2 : 76.4,
        slaMetaLabel: "Meta gerencial: ≥ 85.0%",
        cadenceCompliancePct: options.rebalanced ? 89.6 : 83.8,
        cadenceDeltaLabel: options.rebalanced
          ? "+10.0 pp tras rebalanceo simulado"
          : "+4.2 pp vs. periodo anterior",
        nightShiftGapLabel: isOpt ? "0 brecha" : "+2 asesores",
        nightShiftGapSub: isOpt
          ? "Cobertura nocturna proyectada: 14m"
          : `Reduce 1ra resp. de ${nocheMin}m a 14m`,
        nightShiftGapTone: isOpt ? "emerald" : "coral",
        saturatedCount: saturatedAdvisorsCount,
        atRiskLeadsCount:
          isExactDefault && !options.rebalanced ? 26 : atRiskLeadsCount,
        poolCapacityPct: teamSaturationPct,
        advisors: activeAdvisorsList,
        activeAdvisorsToday: isOpt ? 17 : 14,
        shifts: isOpt ? shiftsOptimizado : shiftsActual,
        aiRecommendation: {
          projectedLift: "+18% leads",
          detailBefore:
            "por cierre de Cyber Posgrado entre 18:00 y 22:00. Reasignar 22 leads de Valeria y Lucía hacia Sofía y activar 2 asesores de refuerzo nocturno eleva el SLA a",
          projectedSla: "89%",
        },
      },
    };
  }

  subscribeRealtime(_onChange: () => void): () => void {
    return () => {};
  }
}
