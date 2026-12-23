"use client";

import { useEffect, useMemo, useState } from "react";

interface ReadingGuideDrawerProps {
  open: boolean;
  onClose: () => void;
  onJumpToSection: (sectionId: string) => void;
}

interface GuideThreshold {
  label: string;
  tone: "emerald" | "amber" | "coral" | "noa" | "navy";
}

interface GuideItem {
  id: string;
  sectionAnchor: string;
  number: string;
  title: string;
  icon: string;
  summary: string;
  whatItMeasures: string[];
  thresholds: GuideThreshold[];
  actionTip: string;
  keywords: string;
}

const GUIDE_SECTIONS: GuideItem[] = [
  {
    id: "filtros",
    sectionAnchor: "sec-header",
    number: "01",
    title: "Encabezado y Filtros en Cascada",
    icon: "filter_alt",
    summary:
      "Controla el corte exacto de fechas, embudo, sede, canal, campaña UTM, facultad, carrera y asesor que recalcula todo el tablero.",
    whatItMeasures: [
      "Selector de Fechas (UTC-5 Perú): 9 presets rápidos o calendario libre + switch «Comparar vs. periodo anterior».",
      "Embudo maestro: alterna entre Vista Consolidada, Admisión Pregrado Pauta Digital y Admisión EAD.",
      "Pauta / Campaña (utm_campaign): permite buscar palabras clave (ej. «Sistemas», «Juliaca», «PRE») y marcar varias campañas a la vez.",
      "Facultad → Escuela: al elegir facultad se depuran las escuelas automáticamente; al elegir escuela se sincroniza su facultad.",
    ],
    thresholds: [
      { label: "Supabase Realtime activo", tone: "emerald" },
      { label: "Exportar Ejecutivo = CSV con filtros", tone: "navy" },
    ],
    actionTip:
      "Usa «Limpiar filtros» para volver siempre a la vista global de convocatoria antes de iniciar una reunión gerencial.",
    keywords:
      "filtros cascada fecha calendario utc-5 embudo utm campaign exportar csv limpiar",
  },
  {
    id: "kpis",
    sectionAnchor: "sec-kpis",
    number: "02",
    title: "6 Tarjetas KPI Ejecutivas",
    icon: "speed",
    summary:
      "Radiografía en 10 segundos de captación, perfilamiento NOA IA, cola crítica SLA, contactabilidad, conversión y saturación del equipo.",
    whatItMeasures: [
      "Leads Totales Captados: volumen de contactos únicos (Contact Id) y mezcla Pauta vs. Orgánico.",
      "Perfilados por NOA IA: mostrará «Sin datos» mientras los archivos Excel actuales no incluyan campos del Agente IA; se activará automáticamente al recibir datos reales por webhook (Nivel de interés y Resumen IA).",
      "Cola Crítica Sin Gestionar: leads activos sin 1er contacto y cuántos superan SLA > 15 min.",
      "Contactabilidad Efectiva: % de leads que llegaron a conversación bidireccional.",
      "Conversión Final (Lamb Admisión): % de inscritos sobre leads totales + ingresantes.",
      "Capacidad del Equipo: medidor radial de carga activa frente al máximo saludable (45 leads/asesor).",
    ],
    thresholds: [
      { label: "NOA IA ≥ 75%", tone: "noa" },
      { label: "Contactabilidad ≥ 65%", tone: "emerald" },
      { label: "Saturación > 88% = Alerta", tone: "coral" },
      { label: "SLA objetivo ≤ 15 min", tone: "amber" },
    ],
    actionTip:
      "Si la Cola Crítica está alta y la Contactabilidad baja, el freno es capacidad comercial (no calidad de marketing). Reasigna cartera o activa NOA IA antes de aumentar pauta.",
    keywords:
      "kpi leads noa ia temperatura caliente tibio frio cola critica sla 15m contactabilidad conversion lamb saturacion radial",
  },
  {
    id: "leads-diarios",
    sectionAnchor: "sec-daily-leads",
    number: "02B",
    title: "Leads Diarios: Pregrado vs. EAD y por Tipo de Campaña",
    icon: "calendar_today",
    summary:
      "Controla el pulso diario exacto en hora Perú (-05) separando Pregrado Pauta Digital vs. Admisión EAD y el aporte de cada tipo de campaña.",
    whatItMeasures: [
      "Resumen Diario: total del último día con ingresos (y delta vs. día anterior), promedio diario, pico máximo y división Pregrado vs. EAD.",
      "Gráfico de Barras Apiladas: alterna con 1 clic entre «Pregrado vs. EAD» y «Por Tipo de Campaña» (Meta Pregrado, Meta EAD y Google Search).",
      "Campañas del día / Tabla día por día: haz clic en cualquier barra o fecha para ver exactamente qué campañas UTM trajeron los leads de ese día.",
    ],
    thresholds: [
      { label: "Azul: Meta Pregrado", tone: "navy" },
      { label: "Violeta: Meta EAD", tone: "noa" },
      { label: "Verde: Google Search", tone: "emerald" },
    ],
    actionTip:
      "Revisa cada mañana la barra del día anterior: si cae de golpe un tipo de campaña (ej. Meta Pregrado o Google Search), detectas el mismo día un problema de saldo, anuncio rechazado o webhook.",
    keywords:
      "diario dia leads pregrado ead tipo campaña meta search tabla diaria pulso hoy ayer",
  },
  {
    id: "detalle-pautas",
    sectionAnchor: "sec-pauta-details",
    number: "03",
    title: "Detalle Operativo: Campañas UTM, Escuelas y Leads",
    icon: "table_chart",
    summary:
      "Baja del resumen gerencial al detalle real de cada campaña, escuela, modalidad, keyword de Google Search y contacto individual.",
    whatItMeasures: [
      "Tab Campañas UTM: cruza Inversión ($ USD) y CPL Meta con Leads, Sin trabajar, Contactados, Interesados, Inscritos y % Contactabilidad.",
      "Tab Escuelas, Modalidades y Search: ranking por carrera/tipo de PRE, peso de A Distancia / Semi-presencial / Presencial / Virtual y términos reales de búsqueda Google (utm_term).",
      "Tab Explorador de Leads: auditoría individual por nombre, teléfono, Contact Id, Opportunities, asesor y fecha (-05).",
    ],
    thresholds: [
      { label: "Clic en campaña = filtra todo", tone: "noa" },
      { label: "Clic en keyword = abre sus leads", tone: "emerald" },
    ],
    actionTip:
      "Ordena visualmente las campañas buscando aquellas con muchos leads pero baja contactabilidad: son dinero bien captado que el equipo aún no ha llamado.",
    keywords:
      "detalle pautas campañas utm escuelas modalidades search terminos keywords explorador leads contact id telefono",
  },
  {
    id: "metas",
    sectionAnchor: "sec-goals",
    number: "04",
    title: "Avance hacia la Meta de Inscritos",
    icon: "flag",
    summary:
      "Mide el cumplimiento real por campus frente a la meta oficial de convocatoria y los días restantes para el cierre.",
    whatItMeasures: [
      "Meta Global: total de inscritos actuales sobre el objetivo combinado de las sedes (Lima 900, Juliaca 550, Tarapoto 350).",
      "Tarjetas interactivas por campus: hacer clic en una sede filtra todo el dashboard a ese campus.",
    ],
    thresholds: [
      { label: "Verde: en ruta a meta", tone: "emerald" },
      { label: "Azul: ritmo intermedio", tone: "navy" },
      { label: "Ámbar: sede rezagada", tone: "amber" },
    ],
    actionTip:
      "Compara el % de avance contra el % de tiempo transcurrido de la convocatoria; si una sede se rezaga, prioriza cierre sobre su cartera de Interesados / Propuesta enviada.",
    keywords: "metas inscritos lima juliaca tarapoto cierre convocatoria sede",
  },
  {
    id: "insights",
    sectionAnchor: "sec-insights",
    number: "05",
    title: "Insights Estratégicos Automatizados",
    icon: "insights",
    summary:
      "Resume en 3 alertas ejecutivas los hallazgos prioritarios del filtro actual sin tener que cruzar tablas manualmente.",
    whatItMeasures: [
      "Capacidad: compara el tiempo promedio de respuesta del Turno Noche contra la meta de 15 min.",
      "Rendimiento de Canal: contrasta participación y conversión de Pauta Digital vs. Orgánico.",
      "Cola y Seguimiento: cuantifica cuántos leads superan los 15 minutos sin primer contacto.",
    ],
    thresholds: [
      { label: "Ámbar: oportunidad de refuerzo", tone: "amber" },
      { label: "Coral: fuga o cola crítica", tone: "coral" },
    ],
    actionTip:
      "Úsalo como guion de apertura en el comité diario de 5 minutos para alinear a Marketing y Admisión en un solo foco.",
    keywords: "insights alertas automaticas capacidad canal cuello de botella",
  },
  {
    id: "evolucion-descartes",
    sectionAnchor: "sec-evolution",
    number: "06",
    title: "Evolución Temporal y Motivos de Descarte",
    icon: "show_chart",
    summary:
      "Compara la velocidad de captación contra la velocidad de inscripción y revela por qué se pierden los postulantes.",
    whatItMeasures: [
      "Granularidad automática: Por Hora (1 día), Diaria (2–14 días) o Semanal (15+ días).",
      "Curvas Leads (azul) vs. Inscritos ×10 (verde): la escala ×10 permite comparar tendencias; pasa el cursor para ver valores reales y conversión %.",
      "Top 5 Motivos de Descarte: muestra si la pérdida es por «No responde», «Factor económico» o «Horarios / modalidad».",
    ],
    thresholds: [
      { label: "Azul sube + Verde plana = represamiento", tone: "amber" },
      { label: "No responde alto = demora en SLA", tone: "coral" },
    ],
    actionTip:
      "Si el principal descarte es «Horarios / modalidad», deriva esos leads de Pregrado presencial hacia Admisión EAD en lugar de perderlos.",
    keywords:
      "evolucion semanal diaria hora curvas inscritos descartes perdida motivos",
  },
  {
    id: "embudo-canales",
    sectionAnchor: "sec-funnel",
    number: "07",
    title: "Embudo Dinámico y Atribución de Canales",
    icon: "filter_list",
    summary:
      "Identifica exactamente en qué transición de etapa se caen los postulantes y qué canales aportan mayor tasa de conversión.",
    whatItMeasures: [
      "Embudo Trapezoidal: muestra volumen, % acumulado desde el inicio y días promedio por fase.",
      "Inspector interactivo: al pasar el cursor sobre una etapa ves la retención «Paso anterior %».",
      "Salidas fuera de ciclo: distingue «Próxima Convocatoria» (recuperables) de «Descartado / No califica».",
      "Donut + Barras de Canal: separa canales de volumen (Meta) de canales de alta intención (Google Search).",
    ],
    thresholds: [
      { label: "Fuga en Etapa 1→2/3 = falta SLA/IA", tone: "coral" },
      { label: "Fuga en Propuesta→Inscrito = fricción pago/Lamb", tone: "amber" },
    ],
    actionTip:
      "Aísla por embudo («Pregrado Pauta Digital» vs. «Admisión EAD») usando las píldoras rápidas para detectar si el cuello de botella está en EAD o en Pregrado.",
    keywords:
      "embudo conversion etapas retencion paso anterior salidas proxima convocatoria donut atribucion canales",
  },
  {
    id: "turnos-asesores",
    sectionAnchor: "sec-shifts",
    number: "08",
    title: "Tiempos por Turno, Ranking de Asesores y Explorador Académico",
    icon: "groups",
    summary:
      "Muestra en qué horario se degrada la atención, qué asesores están saturados y cómo rinde cada facultad o carrera.",
    whatItMeasures: [
      "Barras por Turno (Mañana 08–13h, Tarde 13–18h, Noche 18–22h) contra la línea punteada verde Meta 15m.",
      "Ranking de Asesores (con scroll): muestra activos, 1ra respuesta, cadencia 24/36/72h, % inscripción y estado. Clic en un asesor para auditar su cartera.",
      "Explorador Académico: alterna entre Campus, Facultad y Carrera para comparar volumen y conversión.",
    ],
    thresholds: [
      { label: "Disponible: < 32 activos", tone: "navy" },
      { label: "Carga Óptima: 32 – 45 activos", tone: "emerald" },
      { label: "Saturado: > 45 activos", tone: "coral" },
    ],
    actionTip:
      "Si un asesor tiene > 100 leads sin trabajar mientras otro está en «Disponible», reasigna inmediatamente las colas de los últimos 7 días.",
    keywords:
      "turnos manana tarde noche meta 15m ranking asesores saturado disponible carga optima explorador academico",
  },
  {
    id: "inversion-meta",
    sectionAnchor: "sec-roi",
    number: "09",
    title: "Inversión Publicitaria y Eficiencia de Pauta (Meta Ads USD)",
    icon: "paid",
    summary:
      "Cruza el gasto real en USD de Meta Ads Manager (impresiones, alcance, CPM, frecuencia y CPL) contra los leads reales de Conecta CRM.",
    whatItMeasures: [
      "Monto Gastado USD y Presupuesto Diario comprometido en las campañas activas.",
      "CPL Real CRM (Gasto ÷ Leads CRM) vs. CPL Meta: si el CPL CRM es muy superior al de Meta, hay fuga técnica o duplicados.",
      "Frecuencia e Impresiones / CPM: mide cuántas veces en promedio vio el anuncio cada persona.",
      "Estado de Google Search y EAD: señala claramente las campañas cuyo gasto está pendiente por cargar.",
    ],
    thresholds: [
      { label: "Frecuencia < 3.5x = fresca", tone: "emerald" },
      { label: "Frecuencia 3.5–6x = vigilar", tone: "amber" },
      { label: "Frecuencia > 6x = fatiga creativa", tone: "coral" },
    ],
    actionTip:
      "Renueva anuncios y públicos en campañas con frecuencia > 6x (ej. Juliaca/Tarapoto ~9x) y revisa campañas con CPL CRM muy alto sin interesados (ej. FCE).",
    keywords:
      "inversion meta ads usd cpl cpm impresiones alcance frecuencia fatiga creativa google search presupuesto",
  },
  {
    id: "capacidad-control",
    sectionAnchor: "sec-capacity",
    number: "10",
    title: "Centro de Control de Capacidad y Simuladores",
    icon: "tune",
    summary:
      "Herramienta de simulación «what-if» para planificar reasignaciones de cartera y dotación por turno antes de ejecutar cambios.",
    whatItMeasures: [
      "4 KPIs operativos: Carga Promedio (meta 35–45), Cumplimiento SLA < 15m (meta ≥ 85%), Cadencia 24/36/72h y Brecha Turno Noche.",
      "Botón «Simular Rebalanceo Automático»: proyecta cómo quedaría el equipo si los excesos se repartieran equitativamente (no altera la base de datos).",
      "Planificador de Turnos: alterna entre «Escenario Actual» y «Plan +2 Turno Noche» para proyectar el nuevo SLA.",
    ],
    thresholds: [
      { label: "Carga saludable: 35–45 leads", tone: "emerald" },
      { label: "SLA gerencial: ≥ 85%", tone: "navy" },
    ],
    actionTip:
      "Usa ambos simuladores en comité de admisión para justificar contratación temporal, rotación de turnos nocturnos o activación de automatizaciones NOA IA.",
    keywords:
      "centro control capacidad rebalanceo simulador dotacion turnos noche sla cadencia",
  },
];

const TONE_BADGE: Record<GuideThreshold["tone"], string> = {
  emerald: "bg-emerald-soft text-emerald-text",
  amber: "bg-amber-soft text-amber-text",
  coral: "bg-coral-soft text-coral-text",
  noa: "bg-noa-soft text-noa-violet",
  navy: "bg-cold-soft text-cold-text",
};

function normalizeText(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function ReadingGuideDrawer({
  open,
  onClose,
  onJumpToSection,
}: ReadingGuideDrawerProps) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  const filteredSections = useMemo(() => {
    const q = normalizeText(query.trim());
    if (!q) return GUIDE_SECTIONS;
    return GUIDE_SECTIONS.filter((sec) =>
      normalizeText(
        `${sec.title} ${sec.summary} ${sec.whatItMeasures.join(" ")} ${sec.actionTip} ${sec.keywords}`
      ).includes(q)
    );
  }, [query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Guía de lectura e interpretación del dashboard"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-navy-exec/35 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 w-full max-w-2xl bg-canvas h-full shadow-2xl flex flex-col overflow-hidden">
        {/* Sticky Drawer Header */}
        <div className="bg-card px-6 py-5 border-b border-surface-soft flex flex-col gap-4 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-noa-soft text-noa-violet flex items-center justify-center shrink-0">
                <span
                  className="material-symbols-outlined text-[20px]"
                  aria-hidden="true"
                >
                  menu_book
                </span>
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-indigo-deep">
                  Guía de Lectura e Interpretación
                </h2>
                <p className="text-xs text-slate-muted mt-0.5">
                  Qué mide cada apartado, sus umbrales y qué decisión tomar
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar guía de lectura"
              className="w-9 h-9 rounded-full bg-canvas text-slate-sub hover:bg-surface-soft hover:text-indigo-deep flex items-center justify-center transition cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[20px]">
                close
              </span>
            </button>
          </div>

          {/* Search Bar inside Guide */}
          <div className="relative">
            <span
              className="material-symbols-outlined text-[17px] text-slate-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder='Buscar concepto: "CPL", "Frecuencia", "SLA", "Embudo", "Rebalanceo"...'
              className="w-full rounded-full bg-canvas border border-surface-soft pl-10 pr-9 py-2 text-xs text-indigo-deep placeholder:text-slate-muted focus:outline-none focus:border-noa-violet/50"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Limpiar búsqueda"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-muted hover:text-indigo-deep cursor-pointer"
              >
                <span className="material-symbols-outlined text-[15px]">
                  close
                </span>
              </button>
            )}
          </div>

          {/* Quick Jump Index Pills */}
          {!query && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {GUIDE_SECTIONS.map((sec) => (
                <a
                  key={sec.id}
                  href={`#guide-${sec.id}`}
                  className="px-2.5 py-1 rounded-full bg-canvas text-[11px] font-semibold text-slate-sub hover:bg-navy-exec hover:text-white transition whitespace-nowrap shrink-0"
                >
                  {sec.number}. {sec.title.split(":")[0].split(" y ")[0]}
                </a>
              ))}
            </div>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-4">
          {filteredSections.length === 0 ? (
            <div className="rounded-3xl bg-card p-8 text-center text-xs text-slate-muted shadow-exec">
              No encontramos apartados que coincidan con &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filteredSections.map((sec) => (
              <article
                key={sec.id}
                id={`guide-${sec.id}`}
                className="rounded-3xl bg-card p-5 shadow-exec flex flex-col gap-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-2xl bg-canvas text-navy-exec flex items-center justify-center shrink-0">
                      <span
                        className="material-symbols-outlined text-[18px]"
                        aria-hidden="true"
                      >
                        {sec.icon}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-noa-violet">
                        Apartado {sec.number}
                      </span>
                      <h3 className="font-display text-sm font-bold text-indigo-deep leading-snug">
                        {sec.title}
                      </h3>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onJumpToSection(sec.sectionAnchor);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-canvas text-[11px] font-semibold text-navy-exec hover:bg-navy-exec hover:text-white transition cursor-pointer shrink-0"
                  >
                    Ver en tablero
                    <span
                      className="material-symbols-outlined text-[13px]"
                      aria-hidden="true"
                    >
                      arrow_outward
                    </span>
                  </button>
                </div>

                <p className="text-xs text-slate-sub leading-relaxed">
                  {sec.summary}
                </p>

                {/* Bullet breakdown */}
                <ul className="flex flex-col gap-1.5 pl-1">
                  {sec.whatItMeasures.map((line, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 text-xs text-indigo-deep leading-relaxed"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-navy-exec/50 mt-1.5 shrink-0" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>

                {/* Threshold Badges */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {sec.thresholds.map((t, i) => (
                    <span
                      key={i}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${TONE_BADGE[t.tone]}`}
                    >
                      {t.label}
                    </span>
                  ))}
                </div>

                {/* Decision Tip */}
                <div className="rounded-2xl bg-noa-soft/55 px-3.5 py-2.5 flex items-start gap-2.5">
                  <span
                    className="material-symbols-outlined text-[16px] text-noa-violet mt-0.5 shrink-0"
                    aria-hidden="true"
                  >
                    lightbulb
                  </span>
                  <p className="text-[11px] text-indigo-deep leading-relaxed">
                    <strong className="text-noa-violet">Decisión clave:</strong>{" "}
                    {sec.actionTip}
                  </p>
                </div>
              </article>
            ))
          )}

          {/* Executive Reading Routine */}
          {!query && (
            <section className="rounded-3xl bg-navy-exec text-white p-5 flex flex-col gap-3.5">
              <div className="flex items-center gap-2">
                <span
                  className="material-symbols-outlined text-[18px] text-emerald-win"
                  aria-hidden="true"
                >
                  event_available
                </span>
                <h3 className="font-display text-sm font-bold">
                  Rutina Recomendada de Lectura Gerencial
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="rounded-2xl bg-white/10 p-3.5 flex flex-col gap-1">
                  <span className="text-[10px] font-bold uppercase tracking-wide text-emerald-300">
                    Diaria · 3 min
                  </span>
                  <p className="font-semibold">Filtro Hoy / Ayer</p>
                  <p className="text-[11px] text-white/80 leading-relaxed">
                    Revisar KPI Cola Crítica, Turnos vs. 15m y Explorador de Leads para desatascar el día.
                  </p>
                </div>
                <div className="rounded-2xl bg-white/10 p-3.5 flex flex-col gap-1">
                  <span className="text-[10px] font-bold uppercase tracking-wide text-amber-300">
                    Semanal · 15 min
                  </span>
                  <p className="font-semibold">Filtro Últimos 7 días</p>
                  <p className="text-[11px] text-white/80 leading-relaxed">
                    Auditar Campañas UTM, CPL Meta vs. CRM, Frecuencia &gt; 6x y Términos Search.
                  </p>
                </div>
                <div className="rounded-2xl bg-white/10 p-3.5 flex flex-col gap-1">
                  <span className="text-[10px] font-bold uppercase tracking-wide text-violet-300">
                    Comité · 20 min
                  </span>
                  <p className="font-semibold">Convocatoria Vigente</p>
                  <p className="text-[11px] text-white/80 leading-relaxed">
                    Revisar Metas por Sede, Embudo Dinámico, Motivos de Descarte y Simuladores de Capacidad.
                  </p>
                </div>
              </div>
            </section>
          )}
        </div>
      </aside>
    </div>
  );
}
