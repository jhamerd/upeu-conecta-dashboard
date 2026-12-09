import {
  getTodayLimaIso,
  normalizeDateOrder,
  resolvePresetRange,
} from "@/lib/dateRange";
import type {
  AdvisorFilter,
  CampusFilter,
  CareerFilter,
  DashboardFilters,
  FacultyFilter,
  FilterOption,
  FunnelFilter,
  OriginFilter,
  UtmCampaignOption,
} from "@/types/dashboard";

export function createDefaultFilters(todayIso?: string): DashboardFilters {
  const resolvedToday = todayIso ?? getTodayLimaIso();
  const convRange = resolvePresetRange("convocatoria", resolvedToday);
  return {
    datePreset: "convocatoria",
    dateFrom: convRange.dateFrom,
    dateTo: convRange.dateTo,
    comparePrevious: true,
    funnel: "all",
    origin: "all",
    campaigns: [],
    campus: "all",
    faculty: "all",
    career: "all",
    advisor: "all",
  };
}

export const DEFAULT_FILTERS: DashboardFilters = createDefaultFilters();

/**
 * Vista consolidada + 14 embudos / secuencias reales de UPeU Conecta CRM
 */
export const FUNNEL_OPTIONS: FilterOption<FunnelFilter>[] = [
  {
    value: "all",
    label: "Todos los Embudos (Vista Consolidada)",
    subtitle: "Homologación ejecutiva en 5 Macro-Fases",
    group: "Consolidado",
    badge: "5 Fases",
  },
  {
    value: "pregrado_digital",
    label: "Admisión Pregrado Pauta Digital",
    subtitle: "Meta Ads, Google y TikTok → Lamb Admisión",
    group: "Pregrado",
    badge: "9 Etapas",
  },
  {
    value: "pregrado_lima",
    label: "Admisión Pregrado Campus Lima (Ñaña)",
    subtitle: "Atención presencial, híbrida y visitas campus",
    group: "Pregrado",
    badge: "8 Etapas",
    campuses: ["lima"],
  },
  {
    value: "pregrado_juliaca",
    label: "Admisión Pregrado Campus Juliaca",
    subtitle: "Flujo comercial sede Juliaca y altiplano",
    group: "Pregrado",
    badge: "8 Etapas",
    campuses: ["juliaca"],
  },
  {
    value: "pregrado_tarapoto",
    label: "Admisión Pregrado Campus Tarapoto",
    subtitle: "Flujo comercial sede Tarapoto y selva",
    group: "Pregrado",
    badge: "8 Etapas",
    campuses: ["tarapoto"],
  },
  {
    value: "ead",
    label: "Admisión Educación a Distancia (EAD)",
    subtitle: "Ciclo ágil 100% digital con link de pago",
    group: "EAD & Adultos",
    badge: "7 Etapas",
  },
  {
    value: "traslado_convalidacion",
    label: "Traslados Externos y Convalidación",
    subtitle: "Evaluación de sílabos y convalidación académica",
    group: "EAD & Adultos",
    badge: "6 Etapas",
  },
  {
    value: "posgrado",
    label: "Admisión Posgrado / Posgrado 2027",
    subtitle: "Maestrías, MBA y Doctorados (CV + expediente)",
    group: "Posgrado",
    badge: "6 Etapas",
  },
  {
    value: "cyber_posgrado",
    label: "Campaña Cyber Posgrado",
    subtitle: "Secuencia promocional de alto ticket con NOA IA",
    group: "Posgrado",
    badge: "5 Etapas",
  },
  {
    value: "aniversario_33",
    label: "Campaña 33 Aniversario Posgrado",
    subtitle: "Beneficios corporativos y matrícula anticipada",
    group: "Posgrado",
    badge: "5 Etapas",
  },
  {
    value: "segunda_especialidad",
    label: "Segunda Especialidad y Diplomados",
    subtitle: "Enfermería, Salud Pública y Gestión",
    group: "Posgrado",
    badge: "5 Etapas",
  },
  {
    value: "eventos_pregrado",
    label: "Eventos Pregrado (Open Day & Ferias QR)",
    subtitle: "Registro QR presencial, orientación vocacional",
    group: "Eventos y Red",
    badge: "5 Etapas",
  },
  {
    value: "eventos_posgrado",
    label: "Eventos Posgrado (Webinars & Masterclass)",
    subtitle: "Asistentes en vivo y asesoría ejecutiva",
    group: "Eventos y Red",
    badge: "5 Etapas",
  },
  {
    value: "colegios_convenios",
    label: "Red de Colegios Adventistas y Convenios",
    subtitle: "Postulantes con beca / convenio institucional",
    group: "Eventos y Red",
    badge: "6 Etapas",
  },
  {
    value: "reactivacion_noa",
    label: "Reactivación Próxima Convocatoria (NOA IA)",
    subtitle: "Secuencia automatizada de leads diferidos",
    group: "Automatización",
    badge: "4 Etapas",
  },
];

export const ORIGIN_OPTIONS: FilterOption<OriginFilter>[] = [
  {
    value: "all",
    label: "Todos los canales",
    subtitle: "Pauta Digital + Orgánico consolidado",
    group: "General",
  },
  {
    value: "pauta",
    label: "Pauta Digital (Todos)",
    subtitle: "Meta Ads, Google Search y TikTok Ads",
    group: "Pauta Digital",
    originGroup: "pauta",
  },
  {
    value: "pauta_meta",
    label: "Meta Ads (Lead + WhatsApp)",
    subtitle: "Subcanal Pauta · Facebook & Instagram",
    group: "Pauta Digital",
    originGroup: "pauta",
  },
  {
    value: "pauta_google",
    label: "Google Search Ads",
    subtitle: "Subcanal Pauta · Alta intención búsqueda",
    group: "Pauta Digital",
    originGroup: "pauta",
  },
  {
    value: "pauta_tiktok",
    label: "TikTok Ads",
    subtitle: "Subcanal Pauta · Descubrimiento video",
    group: "Pauta Digital",
    originGroup: "pauta",
  },
  {
    value: "organico",
    label: "Orgánico (Todos)",
    subtitle: "Web, WA Directo, QR, RRSS y Campo",
    group: "Tráfico Orgánico",
    originGroup: "organico",
  },
  {
    value: "organico_web_wa",
    label: "Web Orgánica & WhatsApp Directo",
    subtitle: "Subcanal Orgánico · SEO + Botón WA",
    group: "Tráfico Orgánico",
    originGroup: "organico",
  },
  {
    value: "organico_eventos_qr",
    label: "Eventos / QR Presencial",
    subtitle: "Subcanal Orgánico · Ferias y Open Day",
    group: "Tráfico Orgánico",
    originGroup: "organico",
  },
  {
    value: "organico_rrss",
    label: "Redes Sociales Orgánicas",
    subtitle: "Subcanal Orgánico · FB / IG / TK / LI / YT",
    group: "Tráfico Orgánico",
    originGroup: "organico",
  },
  {
    value: "organico_campo",
    label: "Campo, Colegios y Referidos",
    subtitle: "Subcanal Orgánico · Visitas y red UPeU",
    group: "Tráfico Orgánico",
    originGroup: "organico",
  },
];

export const CAMPUS_OPTIONS: FilterOption<CampusFilter>[] = [
  { value: "all", label: "Todos los Campus", subtitle: "Lima, Juliaca y Tarapoto" },
  { value: "lima", label: "Lima (Ñaña)", subtitle: "Sede Principal · Meta 900 insc." },
  { value: "juliaca", label: "Juliaca", subtitle: "Filial Altiplano · Meta 550 insc." },
  { value: "tarapoto", label: "Tarapoto", subtitle: "Filial Selva · Meta 350 insc." },
];

export const FACULTY_OPTIONS: FilterOption<FacultyFilter>[] = [
  { value: "all", label: "Todas las Facultades" },
  {
    value: "fia",
    label: "FIA (Ingeniería y Arq.)",
    subtitle: "Sistemas, Civil, Arquitectura, Ambiental",
    campuses: ["lima", "juliaca", "tarapoto"],
  },
  {
    value: "fcs",
    label: "FCS (Ciencias de la Salud)",
    subtitle: "Medicina, Enfermería, Psicología, Nutrición",
    campuses: ["lima", "juliaca", "tarapoto"],
  },
  {
    value: "fce",
    label: "FCE (Ciencias Empresariales)",
    subtitle: "Administración, Contabilidad, Marketing",
    campuses: ["lima", "juliaca", "tarapoto"],
  },
  {
    value: "facihed",
    label: "FACIHED (Educación y Hum.)",
    subtitle: "Educación y Ciencias de la Comunicación",
    campuses: ["lima", "juliaca"],
  },
  {
    value: "fat",
    label: "FAT (Facultad de Teología)",
    subtitle: "Teología y Estudios Pastorales",
    campuses: ["lima"],
  },
  {
    value: "epg",
    label: "EPG (Escuela de Posgrado)",
    subtitle: "MBA, Maestrías y Doctorados",
    campuses: ["lima", "juliaca", "tarapoto"],
  },
];

export const CAREER_OPTIONS: FilterOption<CareerFilter>[] = [
  { value: "all", label: "Todas las Carreras / Programas", group: "General" },
  {
    value: "sistemas",
    label: "Ingeniería de Sistemas",
    subtitle: "FIA · Presencial y EAD",
    group: "FIA — Ingeniería y Arq.",
    faculty: "fia",
    campuses: ["lima", "juliaca", "tarapoto"],
  },
  {
    value: "civil",
    label: "Ingeniería Civil",
    subtitle: "FIA · Lima, Juliaca y Tarapoto",
    group: "FIA — Ingeniería y Arq.",
    faculty: "fia",
    campuses: ["lima", "juliaca", "tarapoto"],
  },
  {
    value: "arquitectura",
    label: "Arquitectura",
    subtitle: "FIA · Lima y Juliaca",
    group: "FIA — Ingeniería y Arq.",
    faculty: "fia",
    campuses: ["lima", "juliaca"],
  },
  {
    value: "ambiental",
    label: "Ingeniería Ambiental",
    subtitle: "FIA · Lima y Tarapoto",
    group: "FIA — Ingeniería y Arq.",
    faculty: "fia",
    campuses: ["lima", "tarapoto"],
  },
  {
    value: "alimentos",
    label: "Ingeniería de Industrias Alimentarias",
    subtitle: "FIA · Lima y Juliaca",
    group: "FIA — Ingeniería y Arq.",
    faculty: "fia",
    campuses: ["lima", "juliaca"],
  },
  {
    value: "medicina",
    label: "Medicina Humana",
    subtitle: "FCS · Campus Lima (Ñaña)",
    group: "FCS — Ciencias de la Salud",
    faculty: "fcs",
    campuses: ["lima"],
  },
  {
    value: "enfermeria",
    label: "Enfermería",
    subtitle: "FCS · Tres sedes",
    group: "FCS — Ciencias de la Salud",
    faculty: "fcs",
    campuses: ["lima", "juliaca", "tarapoto"],
  },
  {
    value: "psicologia",
    label: "Psicología",
    subtitle: "FCS · Presencial y EAD",
    group: "FCS — Ciencias de la Salud",
    faculty: "fcs",
    campuses: ["lima", "juliaca", "tarapoto"],
  },
  {
    value: "nutricion",
    label: "Nutrición Humana",
    subtitle: "FCS · Campus Lima",
    group: "FCS — Ciencias de la Salud",
    faculty: "fcs",
    campuses: ["lima"],
  },
  {
    value: "admin",
    label: "Administración y Negocios Internacionales",
    subtitle: "FCE · Presencial y EAD",
    group: "FCE — Ciencias Empresariales",
    faculty: "fce",
    campuses: ["lima", "juliaca", "tarapoto"],
  },
  {
    value: "contabilidad",
    label: "Contabilidad y Gestión Tributaria",
    subtitle: "FCE · Tres sedes",
    group: "FCE — Ciencias Empresariales",
    faculty: "fce",
    campuses: ["lima", "juliaca", "tarapoto"],
  },
  {
    value: "marketing",
    label: "Marketing y Dirección Comercial",
    subtitle: "FCE · Lima y Tarapoto",
    group: "FCE — Ciencias Empresariales",
    faculty: "fce",
    campuses: ["lima", "tarapoto"],
  },
  {
    value: "educacion",
    label: "Educación Inicial y Primaria",
    subtitle: "FACIHED · Lima y Juliaca",
    group: "FACIHED — Educación y Hum.",
    faculty: "facihed",
    campuses: ["lima", "juliaca"],
  },
  {
    value: "comunicacion",
    label: "Ciencias de la Comunicación",
    subtitle: "FACIHED · Campus Lima",
    group: "FACIHED — Educación y Hum.",
    faculty: "facihed",
    campuses: ["lima"],
  },
  {
    value: "mba_gestion",
    label: "MBA / Maestría en Administración",
    subtitle: "EPG · Posgrado & Cyber",
    group: "EPG — Escuela de Posgrado",
    faculty: "epg",
    campuses: ["lima", "juliaca", "tarapoto"],
  },
  {
    value: "maestria_salud",
    label: "Maestría en Salud Pública",
    subtitle: "EPG · Modalidad Semipresencial / Online",
    group: "EPG — Escuela de Posgrado",
    faculty: "epg",
    campuses: ["lima", "juliaca", "tarapoto"],
  },
  {
    value: "maestria_educacion",
    label: "Maestría en Educación y Docencia",
    subtitle: "EPG · Posgrado 2027",
    group: "EPG — Escuela de Posgrado",
    faculty: "epg",
    campuses: ["lima", "juliaca"],
  },
  {
    value: "doctorado_admin",
    label: "Doctorado en Administración",
    subtitle: "EPG · Alto ticket",
    group: "EPG — Escuela de Posgrado",
    faculty: "epg",
    campuses: ["lima"],
  },
];

export const ADVISOR_OPTIONS: FilterOption<AdvisorFilter>[] = [
  {
    value: "all",
    label: "Pool Completo de Asesores",
    subtitle: "Todo el equipo comercial UPeU",
    group: "Equipo",
  },
  {
    value: "carlos",
    label: "Carlos Quispe",
    subtitle: "Lima · Pregrado Digital · 41 activos",
    group: "Lima (Ñaña)",
    badge: "Óptima",
    campuses: ["lima", "tarapoto"],
    funnels: ["all", "pregrado_digital", "pregrado_lima", "eventos_pregrado", "reactivacion_noa"],
  },
  {
    value: "lucia",
    label: "Lucía Fernández",
    subtitle: "Posgrado · Cyber & 33 Aniv. · 56 activos",
    group: "Posgrado & EPG",
    badge: "Saturado",
    campuses: ["lima", "juliaca", "tarapoto"],
    funnels: [
      "all",
      "posgrado",
      "cyber_posgrado",
      "aniversario_33",
      "segunda_especialidad",
      "eventos_posgrado",
    ],
  },
  {
    value: "sofia",
    label: "Sofía Ramos",
    subtitle: "EAD · Nacional · 26 activos",
    group: "EAD & Nacional",
    badge: "Disponible",
    campuses: ["lima", "juliaca", "tarapoto"],
    funnels: ["all", "ead", "traslado_convalidacion", "pregrado_digital", "posgrado", "reactivacion_noa"],
  },
  {
    value: "valeria",
    label: "Valeria Mendoza",
    subtitle: "Lima · Pregrado Sedes · 61 activos",
    group: "Lima (Ñaña)",
    badge: "Saturado",
    campuses: ["lima"],
    funnels: ["all", "pregrado_lima", "pregrado_digital", "eventos_pregrado", "colegios_convenios"],
  },
  {
    value: "diego",
    label: "Diego Paredes",
    subtitle: "Juliaca · Pregrado & Convenios · 37 activos",
    group: "Juliaca",
    badge: "Óptima",
    campuses: ["juliaca", "tarapoto"],
    funnels: ["all", "pregrado_juliaca", "pregrado_digital", "eventos_pregrado", "colegios_convenios"],
  },
  {
    value: "andres",
    label: "Andrés Villalobos",
    subtitle: "Tarapoto · Pregrado & Campo · 34 activos",
    group: "Tarapoto",
    badge: "Óptima",
    campuses: ["tarapoto"],
    funnels: ["all", "pregrado_tarapoto", "pregrado_digital", "eventos_pregrado", "colegios_convenios"],
  },
  {
    value: "camila",
    label: "Camila Torres",
    subtitle: "Posgrado · Maestrías & Webinars · 39 activos",
    group: "Posgrado & EPG",
    badge: "Óptima",
    campuses: ["lima", "juliaca"],
    funnels: ["all", "posgrado", "cyber_posgrado", "aniversario_33", "eventos_posgrado", "segunda_especialidad"],
  },
  {
    value: "jorge",
    label: "Jorge Mamani",
    subtitle: "Juliaca · Traslados & EAD · 29 activos",
    group: "Juliaca",
    badge: "Disponible",
    campuses: ["juliaca", "lima"],
    funnels: ["all", "ead", "traslado_convalidacion", "pregrado_juliaca", "reactivacion_noa"],
  },
];

export const UTM_CAMPAIGN_OPTIONS: UtmCampaignOption[] = [
  {
    utmCampaign: "pregrado_2027_sistemas_lima",
    utmContent: "reel_labs_ia_wa",
    label: "Pregrado Ing. de Sistemas · Lima (Lead + WA)",
    platform: "Meta Ads",
    originKey: "pauta_meta",
    funnel: "pregrado_digital",
    campus: "lima",
    weight: 0.14,
    investmentSoles: 21400,
    cplSoles: 13.8,
    cacSoles: 121,
    enrolled: 176,
    roas: 6.4,
    keywords: ["sistemas", "fia", "lima", "meta", "pregrado", "whatsapp", "ingenieria"],
  },
  {
    utmCampaign: "pregrado_2027_medicina_lima",
    utmContent: "carrusel_simulacion_clinica",
    label: "Pregrado Medicina Humana · Campus Lima",
    platform: "Meta Ads",
    originKey: "pauta_meta",
    funnel: "pregrado_digital",
    campus: "lima",
    weight: 0.13,
    investmentSoles: 24200,
    cplSoles: 15.6,
    cacSoles: 136,
    enrolled: 178,
    roas: 6.1,
    keywords: ["medicina", "salud", "fcs", "lima", "meta", "pregrado"],
  },
  {
    utmCampaign: "pregrado_2027_enfermeria_sedes",
    utmContent: "video_vocacion_juliaca_tarapoto",
    label: "Enfermería 3 Sedes · Lima / Juliaca / Tarapoto",
    platform: "Meta Ads",
    originKey: "pauta_meta",
    funnel: "pregrado_digital",
    campus: "all",
    weight: 0.1,
    investmentSoles: 16800,
    cplSoles: 13.1,
    cacSoles: 124,
    enrolled: 134,
    roas: 5.5,
    keywords: ["enfermeria", "salud", "fcs", "lima", "juliaca", "tarapoto", "meta"],
  },
  {
    utmCampaign: "cyber_posgrado_mba_2027",
    utmContent: "promo_cyber_descuento_30",
    label: "Cyber Posgrado · MBA & Maestrías Gestión",
    platform: "Meta Ads",
    originKey: "pauta_meta",
    funnel: "cyber_posgrado",
    campus: "all",
    weight: 0.11,
    investmentSoles: 18400,
    cplSoles: 18.2,
    cacSoles: 138,
    enrolled: 133,
    roas: 7.8,
    keywords: ["cyber", "posgrado", "mba", "maestria", "epg", "meta", "descuento"],
  },
  {
    utmCampaign: "search_posgrado_maestrias_peru",
    utmContent: "rsa_admision_posgrado_2027",
    label: "Google Search · Maestrías Salud & MBA",
    platform: "Google Ads",
    originKey: "pauta_google",
    funnel: "posgrado",
    campus: "all",
    weight: 0.12,
    investmentSoles: 23600,
    cplSoles: 24.4,
    cacSoles: 162,
    enrolled: 146,
    roas: 9.4,
    keywords: ["google", "search", "posgrado", "maestria", "mba", "salud", "epg"],
  },
  {
    utmCampaign: "search_pregrado_carreras_lima",
    utmContent: "rsa_ingenieria_arquitectura",
    label: "Google Search · Ing. Civil, Sistemas & Arq. Lima",
    platform: "Google Ads",
    originKey: "pauta_google",
    funnel: "pregrado_digital",
    campus: "lima",
    weight: 0.09,
    investmentSoles: 14600,
    cplSoles: 19.5,
    cacSoles: 148,
    enrolled: 98,
    roas: 6.9,
    keywords: ["google", "search", "sistemas", "civil", "arquitectura", "fia", "lima"],
  },
  {
    utmCampaign: "search_aniversario33_epg",
    utmContent: "rsa_bono_33_aniversario",
    label: "Google Search · 33 Aniversario Posgrado",
    platform: "Google Ads",
    originKey: "pauta_google",
    funnel: "aniversario_33",
    campus: "all",
    weight: 0.07,
    investmentSoles: 8500,
    cplSoles: 19.1,
    cacSoles: 146,
    enrolled: 58,
    roas: 7.2,
    keywords: ["google", "aniversario", "33", "posgrado", "cyber", "epg"],
  },
  {
    utmCampaign: "tiktok_ead_estudia_trabaja",
    utmContent: "ugc_horarios_flexibles_v3",
    label: "TikTok Ads · EAD Estudia y Trabaja Nacional",
    platform: "TikTok Ads",
    originKey: "pauta_tiktok",
    funnel: "ead",
    campus: "all",
    weight: 0.09,
    investmentSoles: 12400,
    cplSoles: 11.2,
    cacSoles: 205,
    enrolled: 60,
    roas: 3.4,
    keywords: ["tiktok", "ead", "distancia", "administracion", "sistemas", "psicologia"],
  },
  {
    utmCampaign: "tiktok_openday_lima_juliaca",
    utmContent: "spark_campus_tour_evento",
    label: "TikTok Ads · Evento Open Day Lima & Juliaca",
    platform: "TikTok Ads",
    originKey: "pauta_tiktok",
    funnel: "eventos_pregrado",
    campus: "all",
    weight: 0.08,
    investmentSoles: 8600,
    cplSoles: 10.8,
    cacSoles: 192,
    enrolled: 45,
    roas: 3.8,
    keywords: ["tiktok", "evento", "open day", "lima", "juliaca", "pregrado"],
  },
  {
    utmCampaign: "tiktok_pregrado_tarapoto_2027",
    utmContent: "ugc_vida_universitaria_selva",
    label: "TikTok Ads · Admisión Pregrado Tarapoto",
    platform: "TikTok Ads",
    originKey: "pauta_tiktok",
    funnel: "pregrado_tarapoto",
    campus: "tarapoto",
    weight: 0.07,
    investmentSoles: 6900,
    cplSoles: 11.9,
    cacSoles: 214,
    enrolled: 32,
    roas: 3.1,
    keywords: ["tiktok", "tarapoto", "pregrado", "enfermeria", "sistemas", "selva"],
  },
];

export function getAvailableCampaigns(origin: OriginFilter): UtmCampaignOption[] {
  if (isOrganicoOrigin(origin)) {
    return [];
  }
  if (
    origin === "pauta_meta" ||
    origin === "pauta_google" ||
    origin === "pauta_tiktok"
  ) {
    return UTM_CAMPAIGN_OPTIONS.filter((c) => c.originKey === origin);
  }
  return UTM_CAMPAIGN_OPTIONS;
}

export function isPautaOrigin(origin: OriginFilter): boolean {
  return (
    origin === "pauta" ||
    origin === "pauta_meta" ||
    origin === "pauta_google" ||
    origin === "pauta_tiktok"
  );
}

export function isOrganicoOrigin(origin: OriginFilter): boolean {
  return (
    origin === "organico" ||
    origin === "organico_web_wa" ||
    origin === "organico_eventos_qr" ||
    origin === "organico_rrss" ||
    origin === "organico_campo"
  );
}

export function getAvailableOrigins(funnel: FunnelFilter): FilterOption<OriginFilter>[] {
  if (funnel === "pregrado_digital") {
    return ORIGIN_OPTIONS.filter(
      (o) => o.value === "all" || o.originGroup === "pauta"
    );
  }
  if (funnel === "colegios_convenios") {
    return ORIGIN_OPTIONS.filter(
      (o) => o.value === "all" || o.originGroup === "organico"
    );
  }
  return ORIGIN_OPTIONS;
}

export function getAvailableFaculties(
  campus: CampusFilter,
  funnel: FunnelFilter
): FilterOption<FacultyFilter>[] {
  const isPosgradoOnly =
    funnel === "posgrado" ||
    funnel === "cyber_posgrado" ||
    funnel === "aniversario_33" ||
    funnel === "eventos_posgrado" ||
    funnel === "segunda_especialidad";

  return FACULTY_OPTIONS.filter((f) => {
    if (f.value === "all") return true;
    if (isPosgradoOnly && f.value !== "epg" && f.value !== "fcs" && f.value !== "fce") {
      return false;
    }
    const matchCampus = campus === "all" || !f.campuses || f.campuses.includes(campus);
    return matchCampus;
  });
}

export function getAvailableCareers(
  campus: CampusFilter,
  faculty: FacultyFilter,
  funnel: FunnelFilter
): FilterOption<CareerFilter>[] {
  const validFaculties = getAvailableFaculties(campus, funnel).map((f) => f.value);
  return CAREER_OPTIONS.filter((c) => {
    if (c.value === "all") return true;
    const matchFaculty =
      faculty === "all"
        ? !c.faculty || validFaculties.includes(c.faculty)
        : c.faculty === faculty;
    const matchCampus = campus === "all" || !c.campuses || c.campuses.includes(campus);
    return matchFaculty && matchCampus;
  });
}

export function getAvailableAdvisors(
  campus: CampusFilter,
  funnel: FunnelFilter
): FilterOption<AdvisorFilter>[] {
  return ADVISOR_OPTIONS.filter((a) => {
    if (a.value === "all") return true;
    const matchCampus = campus === "all" || !a.campuses || a.campuses.includes(campus);
    const matchFunnel = funnel === "all" || !a.funnels || a.funnels.includes(funnel);
    return matchCampus && matchFunnel;
  });
}

/**
 * Pure cascading resolver: enforces parent -> child domain integrity across all filters.
 */
export function resolveCascadingFilters(
  current: DashboardFilters,
  patch: Partial<DashboardFilters>
): DashboardFilters {
  const next: DashboardFilters = { ...current, ...patch };

  // Normalize custom date order
  if (patch.dateFrom !== undefined || patch.dateTo !== undefined) {
    const normalized = normalizeDateOrder(next.dateFrom, next.dateTo);
    next.dateFrom = normalized.dateFrom;
    next.dateTo = normalized.dateTo;
  }

  // If a campus-specific funnel is picked, auto-sync campus
  if (patch.funnel === "pregrado_lima") next.campus = "lima";
  if (patch.funnel === "pregrado_juliaca") next.campus = "juliaca";
  if (patch.funnel === "pregrado_tarapoto") next.campus = "tarapoto";

  // 1. Cascade Funnel -> Origin
  const validOrigins = getAvailableOrigins(next.funnel).map((o) => o.value);
  if (!validOrigins.includes(next.origin)) {
    next.origin = "all";
  }

  // 1b. Cascade Origin -> Pauta / Campaña (utm_campaign)
  const validCampaignCodes = new Set(
    getAvailableCampaigns(next.origin).map((c) => c.utmCampaign)
  );
  next.campaigns = (next.campaigns ?? []).filter((code) =>
    validCampaignCodes.has(code)
  );

  // 2. Cascade Campus + Funnel -> Faculty
  const validFaculties = getAvailableFaculties(next.campus, next.funnel).map(
    (f) => f.value
  );
  if (!validFaculties.includes(next.faculty)) {
    next.faculty = "all";
  }

  // 3. Cascade Campus + Faculty + Funnel -> Career
  const validCareers = getAvailableCareers(
    next.campus,
    next.faculty,
    next.funnel
  ).map((c) => c.value);
  if (!validCareers.includes(next.career)) {
    next.career = "all";
  }

  // If career explicitly selected while faculty is "all", auto-sync faculty
  if (patch.career && patch.career !== "all" && next.faculty === "all") {
    const careerMeta = CAREER_OPTIONS.find((c) => c.value === patch.career);
    if (careerMeta?.faculty) {
      next.faculty = careerMeta.faculty;
    }
  }

  // 4. Cascade Campus + Funnel -> Advisor
  const validAdvisors = getAvailableAdvisors(next.campus, next.funnel).map(
    (a) => a.value
  );
  if (!validAdvisors.includes(next.advisor)) {
    next.advisor = "all";
  }

  return next;
}

export function countActiveFilters(filters: DashboardFilters): number {
  let count = 0;
  if (filters.datePreset !== "convocatoria") count++;
  if (filters.funnel !== "all") count++;
  if (filters.origin !== "all") count++;
  if (filters.campaigns.length > 0) count++;
  if (filters.campus !== "all") count++;
  if (filters.faculty !== "all") count++;
  if (filters.career !== "all") count++;
  if (filters.advisor !== "all") count++;
  return count;
}
