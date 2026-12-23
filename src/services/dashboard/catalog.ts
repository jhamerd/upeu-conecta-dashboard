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
 * Embudos reales presentes en los 7 archivos Excel de Conecta CRM:
 * - Admisión Pregrado Pauta Digital (`open Admisión Pregrado Pauta Digital ...`)
 * - Admisión EAD (`open Admisión EAD ...`)
 */
export const FUNNEL_OPTIONS: FilterOption<FunnelFilter>[] = [
  {
    value: "all",
    label: "Todos los Embudos (EAD + Pregrado Digital)",
    subtitle: "Vista consolidada de los 2 embudos de pauta activos",
    group: "Consolidado",
    badge: "2 Embudos",
  },
  {
    value: "pregrado_digital",
    label: "Admisión Pregrado Pauta Digital",
    subtitle: "Meta Ads FIA, FCE, Juliaca, Tarapoto, PRE & Google Search",
    group: "Embudos Activos",
    badge: "Pregrado",
  },
  {
    value: "ead",
    label: "Admisión EAD",
    subtitle: "Meta Ads EAD · A Distancia y Semi-presencial",
    group: "Embudos Activos",
    badge: "EAD",
  },
];

/**
 * Canales reales presentes en los 7 archivos Excel (Meta Ads y Google Search)
 */
export const ORIGIN_OPTIONS: FilterOption<OriginFilter>[] = [
  {
    value: "all",
    label: "Todos los canales (Meta + Google)",
    subtitle: "Total pauta digital cargada desde Conecta CRM",
    group: "General",
  },
  {
    value: "pauta_meta",
    label: "Meta Ads (Facebook)",
    subtitle: "Paid Social · EAD, FIA, FCE, Juliaca, Tarapoto y PRE",
    group: "Pauta Digital",
    originGroup: "pauta",
  },
  {
    value: "pauta_google",
    label: "Google Search Ads",
    subtitle: "Búsqueda · Campaña search_brand_aon_2027",
    group: "Pauta Digital",
    originGroup: "pauta",
  },
];

export const CAMPUS_OPTIONS: FilterOption<CampusFilter>[] = [
  { value: "all", label: "Todos los Campus", subtitle: "Lima, Juliaca, Tarapoto y EAD" },
  { value: "lima", label: "Lima (Ñaña)", subtitle: "Sede Principal · FIA, FCE, PRE, Search" },
  { value: "juliaca", label: "Juliaca", subtitle: "Filial Altiplano · Performance, PRE, Search" },
  { value: "tarapoto", label: "Tarapoto", subtitle: "Filial Selva · Performance, PRE, Search" },
];

export const FACULTY_OPTIONS: FilterOption<FacultyFilter>[] = [
  { value: "all", label: "Todas las Facultades" },
  {
    value: "fia",
    label: "FIA (Ingeniería y Arq.)",
    subtitle: "Civil, Datos e IA, Software, Sistemas, Industrial, Ciberseguridad, Alimentarias",
    campuses: ["lima", "juliaca", "tarapoto"],
  },
  {
    value: "fcs",
    label: "FCS (Ciencias de la Salud)",
    subtitle: "Psicología, Enfermería, Medicina Humana, Nutrición, Tec. Médica, PRE Salud",
    campuses: ["lima", "juliaca", "tarapoto"],
  },
  {
    value: "fce",
    label: "FCE (Ciencias Empresariales)",
    subtitle: "Administración, Contabilidad, Marketing y Negocios Internacionales",
    campuses: ["lima", "juliaca", "tarapoto"],
  },
  {
    value: "facihed",
    label: "FACIHED (Derecho, Educ. y Hum.)",
    subtitle: "Derecho, Educación Inicial, Primaria, Inglés, Educación Física",
    campuses: ["lima", "juliaca", "tarapoto"],
  },
];

/**
 * Escuelas y carreras reales extraídas de los 7 Excel de pauta UPeU
 */
export const CAREER_OPTIONS: FilterOption<CareerFilter>[] = [
  { value: "all", label: "Todas las Escuelas / Programas", group: "General" },
  {
    value: "derecho",
    label: "Derecho",
    subtitle: "FACIHED · EAD y Pregrado Sedes",
    group: "FACIHED — Derecho y Educación",
    faculty: "facihed",
  },
  {
    value: "educacion_especialidad_linguistica_e_ingles",
    label: "Educación · Lingüística e Inglés",
    subtitle: "FACIHED · Modalidad EAD",
    group: "FACIHED — Derecho y Educación",
    faculty: "facihed",
  },
  {
    value: "educacion_inicial_y_puericultura",
    label: "Educación Inicial y Puericultura",
    subtitle: "FACIHED · EAD y Tarapoto",
    group: "FACIHED — Derecho y Educación",
    faculty: "facihed",
  },
  {
    value: "educacion_especialidad_primaria_y_pedagogia_terapeutica",
    label: "Educación Primaria y Pedagogía Terapéutica",
    subtitle: "FACIHED · EAD y Sedes",
    group: "FACIHED — Derecho y Educación",
    faculty: "facihed",
  },
  {
    value: "educacion_especialidad_educacion_fisica_recreacion_y_deportes",
    label: "Educación Física, Recreación y Deportes",
    subtitle: "FACIHED · Pregrado Juliaca",
    group: "FACIHED — Derecho y Educación",
    faculty: "facihed",
  },
  {
    value: "ingenieria_civil",
    label: "Ingeniería Civil",
    subtitle: "FIA · EAD, Lima, Juliaca y Tarapoto",
    group: "FIA — Ingeniería y Arquitectura",
    faculty: "fia",
  },
  {
    value: "ingenieria_de_ciencia_de_datos_e_inteligencia_artificial",
    label: "Ing. de Ciencia de Datos e Inteligencia Artificial",
    subtitle: "FIA · Modalidad EAD",
    group: "FIA — Ingeniería y Arquitectura",
    faculty: "fia",
  },
  {
    value: "ingenieria_de_software",
    label: "Ingeniería de Software",
    subtitle: "FIA · EAD y Lima",
    group: "FIA — Ingeniería y Arquitectura",
    faculty: "fia",
  },
  {
    value: "ingenieria_industrial",
    label: "Ingeniería Industrial",
    subtitle: "FIA · EAD y Lima",
    group: "FIA — Ingeniería y Arquitectura",
    faculty: "fia",
  },
  {
    value: "ingenieria_de_sistemas",
    label: "Ingeniería de Sistemas",
    subtitle: "FIA · EAD, Lima y Juliaca",
    group: "FIA — Ingeniería y Arquitectura",
    faculty: "fia",
  },
  {
    value: "ingenieria_ambiental",
    label: "Ingeniería Ambiental",
    subtitle: "FIA · EAD, Lima y Tarapoto",
    group: "FIA — Ingeniería y Arquitectura",
    faculty: "fia",
  },
  {
    value: "ingenieria_de_industrias_alimentarias",
    label: "Ingeniería de Industrias Alimentarias",
    subtitle: "FIA · Campus Lima",
    group: "FIA — Ingeniería y Arquitectura",
    faculty: "fia",
  },
  {
    value: "ingenieria_de_ciberseguridad",
    label: "Ingeniería de Ciberseguridad",
    subtitle: "FIA · Campus Lima",
    group: "FIA — Ingeniería y Arquitectura",
    faculty: "fia",
  },
  {
    value: "arquitectura_y_urbanismo",
    label: "Arquitectura y Urbanismo",
    subtitle: "FIA · Lima, Juliaca y Tarapoto",
    group: "FIA — Ingeniería y Arquitectura",
    faculty: "fia",
  },
  {
    value: "psicologia",
    label: "Psicología",
    subtitle: "FCS · EAD y Pregrado Sedes",
    group: "FCS — Ciencias de la Salud",
    faculty: "fcs",
  },
  {
    value: "enfermeria",
    label: "Enfermería",
    subtitle: "FCS · Lima, Juliaca y Tarapoto",
    group: "FCS — Ciencias de la Salud",
    faculty: "fcs",
  },
  {
    value: "medicina_humana",
    label: "Medicina Humana",
    subtitle: "FCS · Lima y Juliaca",
    group: "FCS — Ciencias de la Salud",
    faculty: "fcs",
  },
  {
    value: "nutricion_humana",
    label: "Nutrición Humana",
    subtitle: "FCS · Pregrado Sedes",
    group: "FCS — Ciencias de la Salud",
    faculty: "fcs",
  },
  {
    value: "tecnologia_medica_en_laboratorio_clinico_y_anatomia_patologica",
    label: "Tecnología Médica (Lab. Clínico)",
    subtitle: "FCS · Pregrado Juliaca",
    group: "FCS — Ciencias de la Salud",
    faculty: "fcs",
  },
  {
    value: "administracion",
    label: "Administración",
    subtitle: "FCE · EAD, Lima, Juliaca y Tarapoto",
    group: "FCE — Ciencias Empresariales",
    faculty: "fce",
  },
  {
    value: "contabilidad_gestion_tributaria_y_aduanera",
    label: "Contabilidad, Gestión Tributaria y Aduanera",
    subtitle: "FCE · EAD y Sedes",
    group: "FCE — Ciencias Empresariales",
    faculty: "fce",
  },
  {
    value: "marketing_y_negocios_internacionales",
    label: "Marketing y Negocios Internacionales",
    subtitle: "FCE · EAD, Lima y Tarapoto",
    group: "FCE — Ciencias Empresariales",
    faculty: "fce",
  },
  {
    value: "negocios_internacionales_y_gestion_portuaria",
    label: "Negocios Internacionales y Gestión Portuaria",
    subtitle: "FCE · Campus Lima",
    group: "FCE — Ciencias Empresariales",
    faculty: "fce",
  },
  {
    value: "pre_salud",
    label: "PRE Salud",
    subtitle: "Centro Preuniversitario · Presencial y Virtual",
    group: "Centro PRE UPeU",
    faculty: "fcs",
  },
  {
    value: "pre_general",
    label: "PRE General",
    subtitle: "Centro Preuniversitario · Presencial y Virtual",
    group: "Centro PRE UPeU",
  },
  {
    value: "pre_ingenierias",
    label: "PRE Ingenierías",
    subtitle: "Centro Preuniversitario · FIA",
    group: "Centro PRE UPeU",
    faculty: "fia",
  },
  {
    value: "pre_sociales",
    label: "PRE Sociales",
    subtitle: "Centro Preuniversitario · FACIHED",
    group: "Centro PRE UPeU",
    faculty: "facihed",
  },
  {
    value: "pre_derecho",
    label: "PRE Derecho",
    subtitle: "Centro Preuniversitario · Derecho",
    group: "Centro PRE UPeU",
    faculty: "facihed",
  },
];

/**
 * Asesores reales extraídos de los 7 archivos Excel de Conecta CRM
 */
export const ADVISOR_OPTIONS: FilterOption<AdvisorFilter>[] = [
  {
    value: "all",
    label: "Pool Completo de Asesores",
    subtitle: "28 asesores comerciales reales UPeU",
    group: "Equipo",
  },
  {
    value: "migceli_montero",
    label: "Migceli Montero",
    subtitle: "EAD · 1,665 leads asignados",
    group: "Equipo EAD",
  },
  {
    value: "patricia_del_rosario_sanchez_quintanilla",
    label: "Patricia del Rosario Sánchez Quintanilla",
    subtitle: "EAD & Search · 1,015 leads",
    group: "Equipo EAD",
  },
  {
    value: "yajaira_chavez_cubas",
    label: "Yajaira Chávez Cubas",
    subtitle: "EAD · 238 leads",
    group: "Equipo EAD",
  },
  {
    value: "cledys_ariana_tanta_richard",
    label: "Cledys Ariana Tanta Richard",
    subtitle: "Lima / FIA / FCE / Search / PRE · 345 leads",
    group: "Lima & Pauta Digital",
  },
  {
    value: "cesar_caleb_layme_ramos",
    label: "Cesar Caleb Layme Ramos",
    subtitle: "Lima / FIA / FCE / Search · 331 leads",
    group: "Lima & Pauta Digital",
  },
  {
    value: "thania_vanessa_villanueva_bobadilla",
    label: "Thania Vanessa Villanueva Bobadilla",
    subtitle: "Tarapoto · 59 leads",
    group: "Filial Tarapoto",
  },
  {
    value: "miguel_angel_alvarez_perez",
    label: "Miguel Angel Alvarez Perez",
    subtitle: "Tarapoto · 29 leads",
    group: "Filial Tarapoto",
  },
  {
    value: "genesis_guissela_endara_malla",
    label: "Genesis Guissela Endara Malla",
    subtitle: "Tarapoto · 29 leads",
    group: "Filial Tarapoto",
  },
  {
    value: "cristhian_brayan_cachay_puertas",
    label: "Cristhian Brayan Cachay Puertas",
    subtitle: "Tarapoto · 17 leads",
    group: "Filial Tarapoto",
  },
  {
    value: "leidy_diana_miranda_calsin",
    label: "Leidy Diana Miranda Calsin",
    subtitle: "Juliaca · 44 leads",
    group: "Filial Juliaca",
  },
  {
    value: "felimon_braulio_arista_torres",
    label: "Felimon Braulio Arista Torres",
    subtitle: "Juliaca · 36 leads",
    group: "Filial Juliaca",
  },
  {
    value: "marylin_yeni_parisaca_mamani",
    label: "Marylin Yeni Parisaca Mamani",
    subtitle: "Juliaca · 35 leads",
    group: "Filial Juliaca",
  },
  {
    value: "ruth_judith_huanca_chupa",
    label: "Ruth Judith Huanca Chupa",
    subtitle: "Juliaca & PRE · 33 leads",
    group: "Filial Juliaca",
  },
  {
    value: "roger_eric_conrado_torres",
    label: "Roger Eric Conrado Torres",
    subtitle: "Juliaca · 31 leads",
    group: "Filial Juliaca",
  },
  {
    value: "guido_gabriel_apaza_ticona",
    label: "Guido Gabriel Apaza Ticona",
    subtitle: "Juliaca · 25 leads",
    group: "Filial Juliaca",
  },
  {
    value: "felix_omar_lopez_rodriguez",
    label: "Félix Omar López Rodríguez",
    subtitle: "Juliaca · 24 leads",
    group: "Filial Juliaca",
  },
  {
    value: "silvia_gisell_leon_rodriguez",
    label: "Silvia Gisell León Rodríguez",
    subtitle: "Search & Pregrado · 19 leads",
    group: "Otros Asesores",
  },
  {
    value: "jesus_emanuel_cuadra_lara",
    label: "Jesús Emanuel Cuadra Lara",
    subtitle: "Search & Pregrado · 16 leads",
    group: "Otros Asesores",
  },
  {
    value: "manuel_segura_zelada",
    label: "Manuel Segura Zelada",
    subtitle: "Pregrado · 13 leads",
    group: "Otros Asesores",
  },
  {
    value: "moises_david_contreras_gonzales",
    label: "Moisés David Contreras Gonzáles",
    subtitle: "PRE UPeU · 13 leads",
    group: "Otros Asesores",
  },
  {
    value: "hilda_castro_gallardo",
    label: "Hilda Castro Gallardo",
    subtitle: "Lima / FCE · 11 leads",
    group: "Otros Asesores",
  },
  {
    value: "efren_sarmiento_ajalla",
    label: "Efren Sarmiento Ajalla",
    subtitle: "PRE UPeU · 10 leads",
    group: "Otros Asesores",
  },
  {
    value: "josue_daniel_revilla_cabrera",
    label: "Josué Daniel Revilla Cabrera",
    subtitle: "Search · 9 leads",
    group: "Otros Asesores",
  },
];

/**
 * Campañas UTM reales extraídas de los 7 archivos Excel (utm_campaign)
 */
export const UTM_CAMPAIGN_OPTIONS: UtmCampaignOption[] = [
  {
    utmCampaign: "EAD_DERECHO",
    utmContent: "facebook_paid_social",
    label: "EAD Derecho (Meta Ads)",
    platform: "Meta Ads",
    originKey: "pauta_meta",
    funnel: "ead",
    campus: "all",
    weight: 0.11,
    investmentSoles: 0,
    cplSoles: 0,
    cacSoles: 0,
    enrolled: 0,
    roas: 0,
    keywords: ["ead", "derecho", "meta", "facebook", "distancia"],
  },
  {
    utmCampaign: "2027_PERFORMANCE_JUL_GRAL",
    utmContent: "facebook_paid_social",
    label: "Performance Juliaca General 2027",
    platform: "Meta Ads",
    originKey: "pauta_meta",
    funnel: "pregrado_digital",
    campus: "juliaca",
    weight: 0.11,
    investmentSoles: 0,
    cplSoles: 0,
    cacSoles: 0,
    enrolled: 0,
    roas: 0,
    keywords: ["juliaca", "performance", "pregrado", "medicina", "enfermeria", "derecho", "meta"],
  },
  {
    utmCampaign: "EAD_PSICOLOGIA",
    utmContent: "facebook_paid_social",
    label: "EAD Psicología (Meta Ads)",
    platform: "Meta Ads",
    originKey: "pauta_meta",
    funnel: "ead",
    campus: "all",
    weight: 0.09,
    investmentSoles: 0,
    cplSoles: 0,
    cacSoles: 0,
    enrolled: 0,
    roas: 0,
    keywords: ["ead", "psicologia", "salud", "fcs", "semipresencial", "meta"],
  },
  {
    utmCampaign: "EAD_CIVIL",
    utmContent: "facebook_paid_social",
    label: "EAD Ingeniería Civil (Meta Ads)",
    platform: "Meta Ads",
    originKey: "pauta_meta",
    funnel: "ead",
    campus: "all",
    weight: 0.08,
    investmentSoles: 0,
    cplSoles: 0,
    cacSoles: 0,
    enrolled: 0,
    roas: 0,
    keywords: ["ead", "civil", "ingenieria", "fia", "meta"],
  },
  {
    utmCampaign: "EAD_INGLES",
    utmContent: "facebook_paid_social",
    label: "EAD Educación · Lingüística e Inglés",
    platform: "Meta Ads",
    originKey: "pauta_meta",
    funnel: "ead",
    campus: "all",
    weight: 0.07,
    investmentSoles: 0,
    cplSoles: 0,
    cacSoles: 0,
    enrolled: 0,
    roas: 0,
    keywords: ["ead", "ingles", "educacion", "linguistica", "facihed", "meta"],
  },
  {
    utmCampaign: "search_brand_aon_2027",
    utmContent: "Brand_Marca / Brand_Categoria",
    label: "Google Search · Brand Always-On 2027",
    platform: "Google Ads",
    originKey: "pauta_google",
    funnel: "pregrado_digital",
    campus: "all",
    weight: 0.07,
    investmentSoles: 0,
    cplSoles: 0,
    cacSoles: 0,
    enrolled: 0,
    roas: 0,
    keywords: ["google", "search", "brand", "marca", "upeu", "lima", "juliaca", "admision"],
  },
  {
    utmCampaign: "EAD_INICIAL",
    utmContent: "facebook_paid_social",
    label: "EAD Educación Inicial y Puericultura",
    platform: "Meta Ads",
    originKey: "pauta_meta",
    funnel: "ead",
    campus: "all",
    weight: 0.06,
    investmentSoles: 0,
    cplSoles: 0,
    cacSoles: 0,
    enrolled: 0,
    roas: 0,
    keywords: ["ead", "inicial", "educacion", "puericultura", "facihed", "meta"],
  },
  {
    utmCampaign: "EAD_PRIMARIA",
    utmContent: "facebook_paid_social",
    label: "EAD Educación Primaria y Ped. Terapéutica",
    platform: "Meta Ads",
    originKey: "pauta_meta",
    funnel: "ead",
    campus: "all",
    weight: 0.05,
    investmentSoles: 0,
    cplSoles: 0,
    cacSoles: 0,
    enrolled: 0,
    roas: 0,
    keywords: ["ead", "primaria", "educacion", "facihed", "meta"],
  },
  {
    utmCampaign: "EAD_DATOS",
    utmContent: "facebook_paid_social",
    label: "EAD Ciencia de Datos e IA",
    platform: "Meta Ads",
    originKey: "pauta_meta",
    funnel: "ead",
    campus: "all",
    weight: 0.05,
    investmentSoles: 0,
    cplSoles: 0,
    cacSoles: 0,
    enrolled: 0,
    roas: 0,
    keywords: ["ead", "datos", "ia", "inteligencia artificial", "fia", "meta"],
  },
  {
    utmCampaign: "2027_1_CP_FIA",
    utmContent: "facebook_paid_social",
    label: "Campaña Pregrado FIA Lima 2027-I",
    platform: "Meta Ads",
    originKey: "pauta_meta",
    funnel: "pregrado_digital",
    campus: "lima",
    weight: 0.05,
    investmentSoles: 0,
    cplSoles: 0,
    cacSoles: 0,
    enrolled: 0,
    roas: 0,
    keywords: ["fia", "lima", "ingenieria", "alimentarias", "civil", "software", "ciberseguridad", "sistemas", "meta"],
  },
  {
    utmCampaign: "EAD_SOFTWARE",
    utmContent: "facebook_paid_social",
    label: "EAD Ingeniería de Software",
    platform: "Meta Ads",
    originKey: "pauta_meta",
    funnel: "ead",
    campus: "all",
    weight: 0.04,
    investmentSoles: 0,
    cplSoles: 0,
    cacSoles: 0,
    enrolled: 0,
    roas: 0,
    keywords: ["ead", "software", "ingenieria", "fia", "meta"],
  },
  {
    utmCampaign: "2027_PERFORMANCE_TPP_GRAL",
    utmContent: "facebook_paid_social",
    label: "Performance Tarapoto General 2027",
    platform: "Meta Ads",
    originKey: "pauta_meta",
    funnel: "pregrado_digital",
    campus: "tarapoto",
    weight: 0.04,
    investmentSoles: 0,
    cplSoles: 0,
    cacSoles: 0,
    enrolled: 0,
    roas: 0,
    keywords: ["tarapoto", "tpp", "performance", "enfermeria", "derecho", "psicologia", "meta"],
  },
  {
    utmCampaign: "EAD_CONTA",
    utmContent: "facebook_paid_social",
    label: "EAD Contabilidad y Gestión Tributaria",
    platform: "Meta Ads",
    originKey: "pauta_meta",
    funnel: "ead",
    campus: "all",
    weight: 0.04,
    investmentSoles: 0,
    cplSoles: 0,
    cacSoles: 0,
    enrolled: 0,
    roas: 0,
    keywords: ["ead", "contabilidad", "conta", "fce", "meta"],
  },
  {
    utmCampaign: "EAD_ADMIN",
    utmContent: "facebook_paid_social",
    label: "EAD Administración",
    platform: "Meta Ads",
    originKey: "pauta_meta",
    funnel: "ead",
    campus: "all",
    weight: 0.04,
    investmentSoles: 0,
    cplSoles: 0,
    cacSoles: 0,
    enrolled: 0,
    roas: 0,
    keywords: ["ead", "administracion", "admin", "fce", "meta"],
  },
  {
    utmCampaign: "EAD_INDUSTRIAL",
    utmContent: "facebook_paid_social",
    label: "EAD Ingeniería Industrial",
    platform: "Meta Ads",
    originKey: "pauta_meta",
    funnel: "ead",
    campus: "all",
    weight: 0.04,
    investmentSoles: 0,
    cplSoles: 0,
    cacSoles: 0,
    enrolled: 0,
    roas: 0,
    keywords: ["ead", "industrial", "ingenieria", "fia", "meta"],
  },
  {
    utmCampaign: "EAD_AMBIENTAL",
    utmContent: "facebook_paid_social",
    label: "EAD Ingeniería Ambiental",
    platform: "Meta Ads",
    originKey: "pauta_meta",
    funnel: "ead",
    campus: "all",
    weight: 0.03,
    investmentSoles: 0,
    cplSoles: 0,
    cacSoles: 0,
    enrolled: 0,
    roas: 0,
    keywords: ["ead", "ambiental", "ingenieria", "fia", "meta"],
  },
  {
    utmCampaign: "EAD_SISTEMAS",
    utmContent: "facebook_paid_social",
    label: "EAD Ingeniería de Sistemas",
    platform: "Meta Ads",
    originKey: "pauta_meta",
    funnel: "ead",
    campus: "all",
    weight: 0.03,
    investmentSoles: 0,
    cplSoles: 0,
    cacSoles: 0,
    enrolled: 0,
    roas: 0,
    keywords: ["ead", "sistemas", "ingenieria", "fia", "meta"],
  },
  {
    utmCampaign: "2027_1_CP_PRE",
    utmContent: "GR_CP_PRE",
    label: "Centro PRE UPeU 2027-I (Salud / General / Ing.)",
    platform: "Meta Ads",
    originKey: "pauta_meta",
    funnel: "pregrado_digital",
    campus: "all",
    weight: 0.03,
    investmentSoles: 0,
    cplSoles: 0,
    cacSoles: 0,
    enrolled: 0,
    roas: 0,
    keywords: ["pre", "preuniversitario", "salud", "juliaca", "lima", "tarapoto", "virtual", "presencial", "meta"],
  },
  {
    utmCampaign: "EAD_MARKETING",
    utmContent: "facebook_paid_social",
    label: "EAD Marketing y Negocios Internacionales",
    platform: "Meta Ads",
    originKey: "pauta_meta",
    funnel: "ead",
    campus: "all",
    weight: 0.02,
    investmentSoles: 0,
    cplSoles: 0,
    cacSoles: 0,
    enrolled: 0,
    roas: 0,
    keywords: ["ead", "marketing", "negocios", "fce", "meta"],
  },
  {
    utmCampaign: "2027_1_CP_FCE",
    utmContent: "facebook_paid_social",
    label: "Campaña Pregrado FCE Lima 2027-I",
    platform: "Meta Ads",
    originKey: "pauta_meta",
    funnel: "pregrado_digital",
    campus: "lima",
    weight: 0.02,
    investmentSoles: 0,
    cplSoles: 0,
    cacSoles: 0,
    enrolled: 0,
    roas: 0,
    keywords: ["fce", "lima", "administracion", "negocios", "marketing", "contabilidad", "meta"],
  },
];

export function getAvailableCampaigns(
  origin: OriginFilter,
  funnel: FunnelFilter = "all"
): UtmCampaignOption[] {
  if (isOrganicoOrigin(origin)) {
    return [];
  }
  return UTM_CAMPAIGN_OPTIONS.filter((c) => {
    const matchOrigin =
      origin === "pauta_meta" ||
      origin === "pauta_google" ||
      origin === "pauta_tiktok"
        ? c.originKey === origin
        : true;
    const matchFunnel = funnel === "all" || c.funnel === funnel;
    return matchOrigin && matchFunnel;
  });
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
  if (funnel === "ead") {
    return ORIGIN_OPTIONS.filter(
      (o) => o.value === "all" || o.value === "pauta_meta"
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

export function resolveCascadingFilters(
  current: DashboardFilters,
  patch: Partial<DashboardFilters>
): DashboardFilters {
  const next: DashboardFilters = { ...current, ...patch };

  if (patch.dateFrom !== undefined || patch.dateTo !== undefined) {
    const normalized = normalizeDateOrder(next.dateFrom, next.dateTo);
    next.dateFrom = normalized.dateFrom;
    next.dateTo = normalized.dateTo;
  }

  if (patch.funnel === "pregrado_lima") next.campus = "lima";
  if (patch.funnel === "pregrado_juliaca") next.campus = "juliaca";
  if (patch.funnel === "pregrado_tarapoto") next.campus = "tarapoto";

  const validOrigins = getAvailableOrigins(next.funnel).map((o) => o.value);
  if (!validOrigins.includes(next.origin)) {
    next.origin = "all";
  }

  const validCampaignCodes = new Set(
    getAvailableCampaigns(next.origin, next.funnel).map((c) => c.utmCampaign)
  );
  next.campaigns = (next.campaigns ?? []).filter((code) =>
    validCampaignCodes.has(code)
  );

  const validFaculties = getAvailableFaculties(next.campus, next.funnel).map(
    (f) => f.value
  );
  if (!validFaculties.includes(next.faculty)) {
    next.faculty = "all";
  }

  const validCareers = getAvailableCareers(
    next.campus,
    next.faculty,
    next.funnel
  ).map((c) => c.value);
  if (!validCareers.includes(next.career)) {
    next.career = "all";
  }

  if (patch.career && patch.career !== "all" && next.faculty === "all") {
    const careerMeta = CAREER_OPTIONS.find((c) => c.value === patch.career);
    if (careerMeta?.faculty) {
      next.faculty = careerMeta.faculty;
    }
  }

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
