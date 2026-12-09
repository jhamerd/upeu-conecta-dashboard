import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import type { CrmLeadInsert, Json } from "@/lib/supabase/database.types";
import { getSupabaseAdminClient } from "@/lib/supabase/serverAdmin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type AnyRecord = Record<string, unknown>;

function isRecord(v: unknown): v is AnyRecord {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function slugify(value: string): string {
  return normalizeText(value)
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function toStringOrNull(value: unknown): string | null {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  return null;
}

function toBooleanOrUndefined(value: unknown): boolean | undefined {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const n = normalizeText(value);
    if (["true", "1", "si", "yes", "verdadero"].includes(n)) return true;
    if (["false", "0", "no", "falso"].includes(n)) return false;
  }
  if (typeof value === "number") return value !== 0;
  return undefined;
}

function toNumberOrUndefined(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

function toIsoTimestampOrNull(value: unknown): string | null {
  const str = toStringOrNull(value);
  if (!str) return null;
  const dt = new Date(str);
  return Number.isNaN(dt.getTime()) ? null : dt.toISOString();
}

/**
 * Flattens root payload + `custom_fields` + `customData` + `Agente IA` nested maps
 * so keys can be looked up case-insensitively and regardless of nesting.
 */
function buildFieldLookup(payload: AnyRecord): Map<string, unknown> {
  const exactMap = new Map<string, unknown>();

  const registerRecord = (obj: AnyRecord) => {
    for (const [key, val] of Object.entries(obj)) {
      if (val === undefined || val === null) continue;
      if (isRecord(val)) {
        // Also inspect nested group objects (e.g. "Agente IA", "custom_fields", "utm")
        registerRecord(val);
        continue;
      }
      if (!exactMap.has(key)) exactMap.set(key, val);
      const normKey = normalizeText(key);
      if (!exactMap.has(normKey)) exactMap.set(normKey, val);
      const strippedEmojiKey = normalizeText(
        key.replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, "")
      );
      if (strippedEmojiKey && !exactMap.has(strippedEmojiKey)) {
        exactMap.set(strippedEmojiKey, val);
      }
    }
  };

  // Prioritize root fields, then custom_fields / customData / opportunity / contact
  registerRecord(payload);
  for (const nestedKey of [
    "custom_fields",
    "customFields",
    "customData",
    "custom_data",
    "agente_ia",
    "Agente IA",
    "opportunity",
    "contact",
    "attributionSource",
    "lastAttributionSource",
  ]) {
    const nested = payload[nestedKey];
    if (isRecord(nested)) {
      registerRecord(nested);
    }
  }

  return exactMap;
}

function pickField(lookup: Map<string, unknown>, candidates: string[]): unknown {
  for (const key of candidates) {
    if (lookup.has(key)) return lookup.get(key);
    const norm = normalizeText(key);
    if (lookup.has(norm)) return lookup.get(norm);
    const stripped = normalizeText(
      key.replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, "")
    );
    if (stripped && lookup.has(stripped)) return lookup.get(stripped);
  }
  return undefined;
}

function mapNoaTemperature(raw: string | null): "caliente" | "tibio" | "frio" | null {
  if (!raw) return null;
  const n = normalizeText(raw);
  if (n.includes("alto") || n.includes("alta") || n.includes("caliente") || n.includes("hot")) {
    return "caliente";
  }
  if (n.includes("medio") || n.includes("media") || n.includes("tibio") || n.includes("warm")) {
    return "tibio";
  }
  if (n.includes("bajo") || n.includes("baja") || n.includes("frio") || n.includes("cold")) {
    return "frio";
  }
  return null;
}

function mapCampusCode(raw: string | null): string | null {
  if (!raw) return null;
  const n = normalizeText(raw);
  if (n.includes("lima") || n.includes("nana")) return "lima";
  if (n.includes("juliaca")) return "juliaca";
  if (n.includes("tarapoto")) return "tarapoto";
  return slugify(raw) || null;
}

function inferFacultyFromCareer(careerRaw: string | null): string | null {
  if (!careerRaw) return null;
  const n = normalizeText(careerRaw);
  if (
    n.includes("sistemas") ||
    n.includes("civil") ||
    n.includes("arquitectura") ||
    n.includes("ambiental") ||
    n.includes("alimentos") ||
    n.includes("fia")
  ) {
    return "fia";
  }
  if (
    n.includes("medicina") ||
    n.includes("enfermeria") ||
    n.includes("psicologia") ||
    n.includes("nutricion") ||
    n.includes("fcs")
  ) {
    return "fcs";
  }
  if (
    n.includes("administracion") ||
    n.includes("contabilidad") ||
    n.includes("marketing") ||
    n.includes("negocios") ||
    n.includes("fce")
  ) {
    return "fce";
  }
  if (n.includes("educacion") || n.includes("comunicacion") || n.includes("facihed")) {
    return "facihed";
  }
  if (n.includes("teologia") || n.includes("fat")) {
    return "fat";
  }
  if (n.includes("mba") || n.includes("maestria") || n.includes("doctorado") || n.includes("posgrado") || n.includes("epg")) {
    return "epg";
  }
  return null;
}

function mapFunnelCode(funnelCodeRaw: string | null, funnelNameRaw: string | null): string {
  const source = funnelCodeRaw || funnelNameRaw;
  if (!source) return "pregrado_digital";
  const n = normalizeText(source);
  if (n.includes("cyber")) return "cyber_posgrado";
  if (n.includes("33") || n.includes("aniversario")) return "aniversario_33";
  if (n.includes("ead") || n.includes("distancia")) return "ead";
  if (n.includes("traslado") || n.includes("convalid")) return "traslado_convalidacion";
  if (n.includes("segunda") || n.includes("especialidad")) return "segunda_especialidad";
  if (n.includes("colegio") || n.includes("convenio")) return "colegios_convenios";
  if (n.includes("reactiv")) return "reactivacion_noa";
  if (n.includes("evento") && n.includes("posgrado")) return "eventos_posgrado";
  if (n.includes("evento")) return "eventos_pregrado";
  if (n.includes("posgrado")) return "posgrado";
  if (n.includes("pauta") || n.includes("digital")) return "pregrado_digital";
  if (n.includes("lima")) return "pregrado_lima";
  if (n.includes("juliaca")) return "pregrado_juliaca";
  if (n.includes("tarapoto")) return "pregrado_tarapoto";
  return slugify(source) || "pregrado_digital";
}

function inferOriginType(
  explicitOrigin: string | null,
  utmSource: string | null,
  utmMedium: string | null,
  utmCampaign: string | null,
  channelName: string | null
): "pauta" | "organico" {
  if (explicitOrigin) {
    const n = normalizeText(explicitOrigin);
    if (n.includes("pauta") || n.includes("paid") || n.includes("ads") || n.includes("cpc")) {
      return "pauta";
    }
    if (n.includes("organ")) return "organico";
  }

  const combined = normalizeText(
    [utmSource, utmMedium, channelName].filter(Boolean).join(" ")
  );
  if (
    combined.includes("paid") ||
    combined.includes("cpc") ||
    combined.includes("ppc") ||
    combined.includes("ads") ||
    combined.includes("meta") ||
    combined.includes("facebook") ||
    combined.includes("instagram") ||
    combined.includes("tiktok") ||
    combined.includes("google_ads") ||
    (utmCampaign && combined.includes("social"))
  ) {
    return "pauta";
  }

  return "organico";
}

function inferChannelName(
  explicitChannel: string | null,
  utmSource: string | null,
  originType: "pauta" | "organico"
): string {
  if (explicitChannel) return explicitChannel;
  const src = normalizeText(utmSource ?? "");
  if (src.includes("meta") || src.includes("fb") || src.includes("facebook") || src.includes("ig")) {
    return "Meta Ads (Lead + WhatsApp)";
  }
  if (src.includes("google")) return "Google Search Ads";
  if (src.includes("tiktok")) return "TikTok Ads";
  if (src.includes("whatsapp") || src.includes("wa")) return "Web Orgánica & WhatsApp Directo";
  if (src.includes("qr") || src.includes("evento")) return "Eventos / QR Presencial";
  return originType === "pauta" ? "Meta Ads (Lead + WhatsApp)" : "Web Orgánica & WhatsApp Directo";
}

function verifyWebhookSecret(providedSecret: string | null, expectedSecret: string): boolean {
  if (!providedSecret) return false;
  const a = Buffer.from(providedSecret);
  const b = Buffer.from(expectedSecret);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "UPeU Conecta CRM Webhook Ingestion",
    method: "POST",
    authHeader: "x-webhook-secret",
  });
}

export async function POST(request: NextRequest) {
  const expectedSecret = process.env.CONECTA_WEBHOOK_SECRET?.trim();
  if (!expectedSecret) {
    return NextResponse.json(
      { ok: false, error: "CONECTA_WEBHOOK_SECRET no está configurado en el servidor." },
      { status: 500 }
    );
  }

  const providedSecret = request.headers.get("x-webhook-secret")?.trim() ?? null;
  if (!verifyWebhookSecret(providedSecret, expectedSecret)) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized: x-webhook-secret inválido o ausente." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Payload JSON inválido." },
      { status: 400 }
    );
  }

  if (!isRecord(body)) {
    return NextResponse.json(
      { ok: false, error: "El cuerpo del webhook debe ser un objeto JSON." },
      { status: 400 }
    );
  }

  const lookup = buildFieldLookup(body);

  // 1. Llave única para UPSERT sin duplicados
  const conectaLeadId = toStringOrNull(
    pickField(lookup, [
      "conecta_lead_id",
      "opportunity_id",
      "opportunityId",
      "lead_id",
      "leadId",
      "id",
      "contact_id",
      "contactId",
    ])
  );

  if (!conectaLeadId) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Falta identificador único de oportunidad (conecta_lead_id / opportunity_id / id).",
      },
      { status: 400 }
    );
  }

  // 2. Campos de Perfilamiento NOA IA y grupo "Agente IA"
  const rawInterest = toStringOrNull(
    pickField(lookup, [
      "🔥 Nivel de interés",
      "Nivel de interés",
      "nivel_de_interes",
      "noa_temperature",
      "temperatura",
      "interest_level",
    ])
  );
  const noaTemperature = mapNoaTemperature(rawInterest);

  const rawCareer = toStringOrNull(
    pickField(lookup, [
      "🤖 Código Pregrado",
      "Código Pregrado",
      "codigo_pregrado",
      "career_code",
      "carrera",
      "programa",
    ])
  );
  const careerCode = rawCareer ? slugify(rawCareer) : null;

  const rawCampus = toStringOrNull(
    pickField(lookup, [
      "🤖 Sede Pregrado",
      "Sede Pregrado",
      "sede_pregrado",
      "campus_code",
      "campus",
      "sede",
    ])
  );
  const campusCode = mapCampusCode(rawCampus);

  const rawFaculty = toStringOrNull(
    pickField(lookup, ["faculty_code", "facultad", "faculty"])
  );
  const facultyCode = rawFaculty
    ? slugify(rawFaculty)
    : inferFacultyFromCareer(rawCareer);

  const modality = toStringOrNull(
    pickField(lookup, [
      "🤖 Modalidad Pregrado",
      "Modalidad Pregrado",
      "modalidad_pregrado",
      "modality",
      "modalidad",
    ])
  );

  const aiSummary = toStringOrNull(
    pickField(lookup, [
      "📝 Resumen IA",
      "Resumen IA",
      "resumen_ia",
      "ai_summary",
      "noa_summary",
    ])
  );

  const explicitNoaProfiled = toBooleanOrUndefined(
    pickField(lookup, ["noa_profiled", "perfilado_noa"])
  );
  const noaProfiled =
    explicitNoaProfiled ??
    Boolean(noaTemperature || aiSummary || careerCode || campusCode || modality);

  // 3. Embudo y Etapa
  const funnelName = toStringOrNull(
    pickField(lookup, ["funnel_name", "pipeline_name", "pipelineName", "embudo"])
  );
  const funnelCode = mapFunnelCode(
    toStringOrNull(pickField(lookup, ["funnel_code", "pipeline_id", "pipelineId"])),
    funnelName
  );

  const stageName = toStringOrNull(
    pickField(lookup, ["stage_name", "pipleline_stage", "pipeline_stage", "stageName", "etapa"])
  );
  const stageCodeRaw = toStringOrNull(
    pickField(lookup, ["stage_code", "stage_id", "stageId"])
  );
  const stageCode = stageCodeRaw
    ? slugify(stageCodeRaw)
    : stageName
    ? slugify(stageName)
    : "nuevo";
  const stageOrder = toNumberOrUndefined(
    pickField(lookup, ["stage_order", "stageOrder", "orden_etapa"])
  ) ?? 1;

  // 4. Marketing y UTMs
  const utmSource = toStringOrNull(pickField(lookup, ["utm_source", "utmSource"]));
  const utmMedium = toStringOrNull(pickField(lookup, ["utm_medium", "utmMedium"]));
  const utmCampaign = toStringOrNull(
    pickField(lookup, ["utm_campaign", "utmCampaign", "campaign"])
  );
  const utmContent = toStringOrNull(pickField(lookup, ["utm_content", "utmContent"]));
  const utmTerm = toStringOrNull(pickField(lookup, ["utm_term", "utmTerm"]));

  const explicitChannel = toStringOrNull(
    pickField(lookup, ["channel_name", "channel", "source"])
  );
  const originType = inferOriginType(
    toStringOrNull(pickField(lookup, ["origin_type", "origen", "traffic_type"])),
    utmSource,
    utmMedium,
    utmCampaign,
    explicitChannel
  );
  const channelName = inferChannelName(explicitChannel, utmSource, originType);
  const firstTouchChannel =
    toStringOrNull(pickField(lookup, ["first_touch_channel"])) ?? channelName;
  const closingChannel = toStringOrNull(
    pickField(lookup, ["closing_channel"])
  );

  // 5. Gestión Comercial, SLA y Estados de Salida
  const advisorEmail = toStringOrNull(
    pickField(lookup, [
      "advisor_email",
      "assigned_to_email",
      "owner_email",
      "user_email",
      "asesor_email",
    ])
  );
  const createdAt = toIsoTimestampOrNull(
    pickField(lookup, ["created_at", "date_created", "dateAdded"])
  );
  const firstManagedAt = toIsoTimestampOrNull(
    pickField(lookup, [
      "first_managed_at",
      "first_contact_at",
      "fecha_primer_contacto",
    ])
  );

  const normalizedStage = normalizeText(`${stageCode} ${stageName ?? ""}`);
  const isEnrolled =
    toBooleanOrUndefined(pickField(lookup, ["is_enrolled", "inscrito"])) ??
    (normalizedStage.includes("inscrito") || normalizedStage.includes("matricul"));
  const isAdmitted =
    toBooleanOrUndefined(pickField(lookup, ["is_admitted", "ingresante"])) ??
    normalizedStage.includes("ingresante");
  const isBidirectional =
    toBooleanOrUndefined(pickField(lookup, ["is_bidirectional", "contactado"])) ??
    Boolean(firstManagedAt || normalizedStage.includes("contact") || isEnrolled);
  const cadenceCompliant =
    toBooleanOrUndefined(pickField(lookup, ["cadence_compliant"])) ?? true;

  const discardReason = toStringOrNull(
    pickField(lookup, ["discard_reason", "motivo_descarte", "lost_reason"])
  );
  const explicitExit = toStringOrNull(
    pickField(lookup, ["exit_status", "opportunity_status", "status"])
  );
  let exitStatus = "activo";
  if (explicitExit) {
    const ne = normalizeText(explicitExit);
    if (ne.includes("proxima") || ne.includes("posterga")) {
      exitStatus = "proxima_convocatoria";
    } else if (
      ne.includes("descart") ||
      ne.includes("lost") ||
      ne.includes("perdido") ||
      ne.includes("abandon")
    ) {
      exitStatus = "descartado";
    }
  } else if (discardReason || normalizedStage.includes("descart")) {
    exitStatus = "descartado";
  } else if (normalizedStage.includes("proxima_convocatoria")) {
    exitStatus = "proxima_convocatoria";
  }

  const recordToUpsert: CrmLeadInsert = {
    conecta_lead_id: conectaLeadId,
    ...(createdAt ? { created_at: createdAt } : {}),
    funnel_code: funnelCode,
    funnel_name: funnelName,
    stage_code: stageCode,
    stage_name: stageName ?? stageCode,
    stage_order: stageOrder,
    noa_profiled: noaProfiled,
    noa_temperature: noaTemperature,
    campus_code: campusCode,
    faculty_code: facultyCode,
    career_code: careerCode,
    modality,
    ai_summary: aiSummary,
    origin_type: originType,
    channel_name: channelName,
    utm_source: utmSource,
    utm_medium: utmMedium,
    utm_campaign: utmCampaign,
    utm_content: utmContent,
    utm_term: utmTerm,
    first_touch_channel: firstTouchChannel,
    closing_channel: closingChannel,
    advisor_email: advisorEmail,
    first_managed_at: firstManagedAt,
    is_bidirectional: isBidirectional,
    cadence_compliant: cadenceCompliant,
    is_admitted: isAdmitted,
    is_enrolled: isEnrolled,
    exit_status: exitStatus,
    discard_reason: discardReason,
    raw_payload: body as Json,
  };

  try {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from("crm_leads")
      .upsert(recordToUpsert, { onConflict: "conecta_lead_id" })
      .select(
        "id, conecta_lead_id, funnel_code, stage_code, noa_temperature, campus_code, faculty_code, career_code, advisor_id, first_response_minutes, shift_bucket, updated_at"
      )
      .single();

    if (error) {
      return NextResponse.json(
        {
          ok: false,
          error: "Error al ejecutar UPSERT en Supabase public.crm_leads.",
          details: error.message,
          hint: error.hint,
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        action: "upserted",
        lead: data,
      },
      { status: 200 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error inesperado en el servidor.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
