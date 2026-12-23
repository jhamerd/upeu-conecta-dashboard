"""
UPeU Conecta CRM — Excel Pauta Ingestion Script -> Supabase (public.crm_leads, crm_advisors, crm_campaigns)
Reads all 7 V2 Excel exports from DASHBOARD MARKETING, normalizes columns/typos,
deduplicates by Contact Id, and upserts cleanly into Supabase via REST API.
"""

from __future__ import annotations

import json
import os
import re
import unicodedata
import urllib.error
import urllib.request
from collections import Counter
from datetime import datetime
from pathlib import Path
from typing import Any

import openpyxl

ROOT_DIR = Path(__file__).resolve().parent.parent

EXCEL_SPECS = [
    {
        "filename": "META ADS DERECHO V2.xlsx",
        "source_tag": "PAUTA META ADS EAD",
        "default_funnel": "ead",
        "default_funnel_name": "Admisión EAD",
        "default_channel": "Meta Ads (Lead + WhatsApp)",
        "default_origin": "pauta",
    },
    {
        "filename": "META ADS FIA V2.xlsx",
        "source_tag": "META ADS FIA",
        "default_funnel": "pregrado_digital",
        "default_funnel_name": "Admisión Pregrado Pauta Digital",
        "default_channel": "Meta Ads (Lead + WhatsApp)",
        "default_origin": "pauta",
    },
    {
        "filename": "META ADS FCE V2.xlsx",
        "source_tag": "META ADS FCE",
        "default_funnel": "pregrado_digital",
        "default_funnel_name": "Admisión Pregrado Pauta Digital",
        "default_channel": "Meta Ads (Lead + WhatsApp)",
        "default_origin": "pauta",
    },
    {
        "filename": "META ADS JULIACA V2.xlsx",
        "source_tag": "PAUTA META ADS JULIACA",
        "default_funnel": "pregrado_digital",
        "default_funnel_name": "Admisión Pregrado Pauta Digital",
        "default_channel": "Meta Ads (Lead + WhatsApp)",
        "default_origin": "pauta",
    },
    {
        "filename": "META ADS PRE V2.xlsx",
        "source_tag": "META DATA PRE",
        "default_funnel": "pregrado_digital",
        "default_funnel_name": "Admisión Pregrado Pauta Digital",
        "default_channel": "Meta Ads (Lead + WhatsApp)",
        "default_origin": "pauta",
    },
    {
        "filename": "META ADS TARAPOTO V2.xlsx",
        "source_tag": "PAUTA META ADS TARAPOTO",
        "default_funnel": "pregrado_digital",
        "default_funnel_name": "Admisión Pregrado Pauta Digital",
        "default_channel": "Meta Ads (Lead + WhatsApp)",
        "default_origin": "pauta",
    },
    {
        "filename": "PAUTA SEARCH GOOGLE V2.xlsx",
        "source_tag": "PAUTA SEARCH GOOGLE",
        "default_funnel": "pregrado_digital",
        "default_funnel_name": "Admisión Pregrado Pauta Digital",
        "default_channel": "Google Search Ads",
        "default_origin": "pauta",
    },
]


def load_env_local() -> dict[str, str]:
    env_path = ROOT_DIR / ".env.local"
    env: dict[str, str] = {}
    if env_path.exists():
        for line in env_path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            env[k.strip()] = v.strip()
    return env


def strip_accents(s: str) -> str:
    return "".join(
        c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn"
    )


def slugify(s: str) -> str:
    cleaned = strip_accents(s).lower().strip()
    cleaned = re.sub(r"[^a-z0-9]+", "_", cleaned)
    return cleaned.strip("_")


def clean_str(val: Any) -> str:
    if val is None:
        return ""
    return str(val).strip()


def to_lima_iso(val: Any) -> str | None:
    if val is None or val == "":
        return None
    if isinstance(val, datetime):
        return val.strftime("%Y-%m-%dT%H:%M:%S-05:00")
    s = str(val).strip()
    for fmt in ("%m/%d/%Y %H:%M", "%m/%d/%Y %H:%M:%S", "%Y-%m-%d %H:%M:%S", "%Y-%m-%d"):
        try:
            dt = datetime.strptime(s, fmt)
            return dt.strftime("%Y-%m-%dT%H:%M:%S-05:00")
        except ValueError:
            continue
    return None


def normalize_campus(raw: str) -> str | None:
    if not raw:
        return None
    n = strip_accents(raw).lower().strip()
    if "lima" in n or "nana" in n:
        return "lima"
    if "juliaca" in n:
        return "juliaca"
    if "tarapoto" in n:
        return "tarapoto"
    if "todos" in n:
        return None
    return slugify(raw) or None


def normalize_school_label(raw: str) -> str:
    if not raw:
        return ""
    s = raw.strip()
    # Fix known export typos / casing inconsistencies
    n = strip_accents(s).lower()
    canonical = {
        "eduacion inicial y puericultura": "Educación Inicial y Puericultura",
        "educacion inicial y puericultura": "Educación Inicial y Puericultura",
        "especialidad de educacion primaria y pedagogia terapeutica": "Educación, Especialidad Primaria y Pedagogía Terapéutica",
        "educacion, especialidad primaria y pedagogia terapeutica": "Educación, Especialidad Primaria y Pedagogía Terapéutica",
        "ingenieria civil": "Ingeniería Civil",
        "ingenieria de software": "Ingeniería de Software",
        "ingenieria de sistemas": "Ingeniería de Sistemas",
        "ingenieria industrial": "Ingeniería Industrial",
        "ingenieria ambiental": "Ingeniería Ambiental",
        "ingenieria de industrias alimentarias": "Ingeniería de Industrias Alimentarias",
        "ingenieria de ciberseguridad": "Ingeniería de Ciberseguridad",
        "arquitectura y urbanismo": "Arquitectura y Urbanismo",
        "contabilidad, gestion tributaria y aduanera": "Contabilidad, Gestión Tributaria y Aduanera",
        "marketing y negocios internacionales": "Marketing y Negocios Internacionales",
        "negocios internacionales y gestion portuaria": "Negocios Internacionales y Gestión Portuaria",
    }
    return canonical.get(n, s)


def infer_faculty(school_label: str, utm_campaign: str) -> str | None:
    n = strip_accents(f"{school_label} {utm_campaign}").lower()
    if any(k in n for k in ["fia", "ingenier", "arquitect", "sistemas", "software", "civil", "datos", "industrial", "ambiental", "ciberseguridad", "alimentarias"]):
        return "fia"
    if any(k in n for k in ["medicina", "enfermer", "psicolog", "nutricion", "tecnologia medica", "pre salud", "salud"]):
        return "fcs"
    if any(k in n for k in ["fce", "administrac", "contabil", "marketing", "negocios", "conta", "admin"]):
        return "fce"
    if any(k in n for k in ["derecho", "educacion", "inicial", "primaria", "ingles", "linguistica", "comunicacion", "sociales"]):
        return "facihed"
    if "teologia" in n:
        return "fat"
    if any(k in n for k in ["posgrado", "maestria", "mba", "doctorado", "diplomado"]):
        return "epg"
    return None


def normalize_utm_campaign(raw: str) -> str | None:
    if not raw:
        return None
    s = raw.strip()
    if s.lower() == "ead_ingles":
        return "EAD_INGLES"
    return s


# Inversión real reportada en Meta Ads Manager (USD) — excluye 2027_1_BRAND_AON y 2027_TacticasInteraccion
META_ADS_INVESTMENT_USD: dict[str, dict[str, Any]] = {
    "2027_1_CP_PRE": {
        "spend_usd": 62.62,
        "cpl_meta_usd": 0.74,
        "daily_budget_usd": 15.00,
        "impressions": 45159,
        "reach": 14979,
        "frequency": 3.01,
        "cpm_usd": 1.39,
    },
    "2027_1_CP_FIA": {
        "spend_usd": 726.19,
        "cpl_meta_usd": 3.65,
        "daily_budget_usd": 50.00,
        "impressions": 295581,
        "reach": 82790,
        "frequency": 3.57,
        "cpm_usd": 2.46,
    },
    "2027_PERFORMANCE_JUL_GRAL": {
        "spend_usd": 937.74,
        "cpl_meta_usd": 1.88,
        "daily_budget_usd": 20.00,
        "impressions": 816430,
        "reach": 90884,
        "frequency": 8.98,
        "cpm_usd": 1.15,
    },
    "2027_PERFORMANCE_TPP_GRAL": {
        "spend_usd": 1144.55,
        "cpl_meta_usd": 6.69,
        "daily_budget_usd": 20.00,
        "impressions": 652439,
        "reach": 72069,
        "frequency": 9.05,
        "cpm_usd": 1.75,
    },
    "2027_1_CP_FCE": {
        "spend_usd": 657.16,
        "cpl_meta_usd": 8.88,
        "daily_budget_usd": 50.00,
        "impressions": 255220,
        "reach": 71561,
        "frequency": 3.57,
        "cpm_usd": 2.57,
    },
}

EXCLUDED_CAMPAIGNS = {"2027_1_BRAND_AON", "2027_TacticasInteraccion", "2027-tacticasinteraccion"}


def parse_opportunity(opp_raw: str, default_funnel: str, default_funnel_name: str) -> dict[str, Any]:
    """
    Parses Conecta CRM comma-separated Opportunities strictly focusing on the 2 real
    active pauta funnels:
      1) `Admisión EAD` (`ead`)
      2) `Admisión Pregrado Pauta Digital` (`pregrado_digital`)
    """
    tokens = [t.strip() for t in opp_raw.split(",") if t.strip()]
    if not tokens:
        return {
            "funnel_code": default_funnel,
            "funnel_name": default_funnel_name,
            "stage_code": "sin_trabajar" if default_funnel == "ead" else "nuevo_sin_gestionar",
            "stage_name": "Sin trabajar" if default_funnel == "ead" else "Nuevo / Sin gestionar",
            "stage_order": 1,
            "is_bidirectional": False,
            "is_enrolled": False,
            "is_admitted": False,
            "noa_profiled": False,
            "noa_temperature": None,
            "exit_status": "activo",
            "discard_reason": None,
        }

    # Filter strictly to tokens belonging to Admisión EAD or Admisión Pregrado Pauta Digital
    relevant_tokens = [
        t for t in tokens
        if "admision ead" in strip_accents(t).lower()
        or "pauta digital" in strip_accents(t).lower()
    ]
    pool = relevant_tokens if relevant_tokens else tokens

    def score_token(tok: str) -> tuple[int, int]:
        nt = strip_accents(tok).lower()
        exact_default = 2 if (
            (default_funnel == "ead" and "admision ead" in nt)
            or (default_funnel == "pregrado_digital" and "pauta digital" in nt)
        ) else (1 if ("admision ead" in nt or "pauta digital" in nt) else 0)
        stage_rank = 1
        if "inscrito" in nt or "matriculado" in nt:
            stage_rank = 6
        elif "propuesta" in nt or "interesado" in nt:
            stage_rank = 4
        elif "contact" in nt:
            stage_rank = 3
        elif "pre-calificado" in nt or "precalificado" in nt or "registrado en landing" in nt:
            stage_rank = 2
        elif "descartado" in nt or "no calificado" in nt:
            stage_rank = 2
        return (exact_default, stage_rank)

    chosen = max(pool, key=score_token)
    n = strip_accents(chosen).lower()

    # Strictly normalize into the 2 real funnels (ead | pregrado_digital)
    if "admision ead" in n:
        funnel_code = "ead"
        funnel_name = "Admisión EAD"
    elif "pauta digital" in n:
        funnel_code = "pregrado_digital"
        funnel_name = "Admisión Pregrado Pauta Digital"
    else:
        funnel_code = default_funnel
        funnel_name = default_funnel_name

    # Exact stage extraction per funnel
    is_enrolled = "inscrito" in n or "matriculado" in n
    is_admitted = "ingresante" in n
    is_next_conv = "proxima convocatoria" in n
    is_discarded = (
        "descartado" in n
        or "no calificado" in n
        or "no responde" in n
        or n.startswith("lost ")
    ) and not is_next_conv

    if funnel_code == "ead":
        if is_enrolled:
            stage_code, stage_name, stage_order = "inscrito", "Inscrito EAD", 5
            is_bidirectional, noa_profiled, noa_temp = True, True, "caliente"
        elif "interesado" in n and "contactado" not in n:
            stage_code, stage_name, stage_order = "interesado", "Interesado", 4
            is_bidirectional, noa_profiled, noa_temp = True, True, "caliente"
        elif "contactado" in n or "en contacto" in n:
            stage_code, stage_name, stage_order = "contactado", "Contactado", 3
            is_bidirectional, noa_profiled, noa_temp = True, True, "tibio"
        elif "pre-calificado" in n or "precalificado" in n:
            stage_code, stage_name, stage_order = "pre_calificado", "Pre-calificado", 2
            is_bidirectional, noa_profiled, noa_temp = False, True, "tibio"
        elif is_discarded:
            stage_code, stage_name, stage_order = "no_calificados", "No Calificados", 2
            is_bidirectional, noa_profiled, noa_temp = False, False, "frio"
        else:
            stage_code, stage_name, stage_order = "sin_trabajar", "Sin trabajar", 1
            is_bidirectional, noa_profiled, noa_temp = False, False, None
    else:
        # Admisión Pregrado Pauta Digital
        if is_enrolled:
            stage_code, stage_name, stage_order = "inscrito", "Inscrito", 5
            is_bidirectional, noa_profiled, noa_temp = True, True, "caliente"
        elif "propuesta enviada" in n or ("interesado" in n and "contactado" not in n):
            stage_code, stage_name, stage_order = "propuesta_enviada", "Interesado / Propuesta enviada", 4
            is_bidirectional, noa_profiled, noa_temp = True, True, "caliente"
        elif "en contacto" in n or "contactado" in n:
            stage_code, stage_name, stage_order = "en_contacto", "En contacto (1er a 3er intento)", 3
            is_bidirectional, noa_profiled, noa_temp = True, True, "tibio"
        elif "registrado en landing" in n or "formulario recibido" in n:
            stage_code, stage_name, stage_order = "registrado_landing", "Registrado en landing", 2
            is_bidirectional, noa_profiled, noa_temp = False, True, "tibio"
        elif is_discarded:
            stage_code, stage_name, stage_order = "descartado", "Descartado / No responde/No califica", 2
            is_bidirectional, noa_profiled, noa_temp = False, False, "frio"
        else:
            stage_code, stage_name, stage_order = "nuevo_sin_gestionar", "Nuevo / Sin gestionar", 1
            is_bidirectional, noa_profiled, noa_temp = False, False, None

    exit_status = "activo"
    discard_reason = None
    if is_next_conv:
        exit_status = "proxima_convocatoria"
    elif is_discarded:
        exit_status = "descartado"
        if "no responde" in n:
            discard_reason = "No responde / No califica"
        elif "no calificado" in n:
            discard_reason = "No Calificados (EAD)"
        else:
            discard_reason = "Descartado en gestión CRM"

    return {
        "funnel_code": funnel_code,
        "funnel_name": funnel_name,
        "stage_code": stage_code,
        "stage_name": stage_name,
        "stage_order": stage_order,
        "is_bidirectional": is_bidirectional,
        "is_enrolled": is_enrolled,
        "is_admitted": is_admitted,
        "noa_profiled": noa_profiled,
        "noa_temperature": noa_temp,
        "exit_status": exit_status,
        "discard_reason": discard_reason,
    }


def make_initials(full_name: str) -> str:
    parts = [p for p in re.split(r"\s+", full_name.strip()) if p]
    if not parts:
        return "UP"
    if len(parts) == 1:
        return parts[0][:2].upper()
    return (parts[0][0] + parts[-1][0]).upper()


def supabase_request(
    base_url: str,
    service_key: str,
    method: str,
    path: str,
    payload: Any = None,
    extra_headers: dict[str, str] | None = None,
) -> Any:
    url = f"{base_url.rstrip('/')}{path}"
    headers = {
        "apikey": service_key,
        "Authorization": f"Bearer {service_key}",
        "Content-Type": "application/json",
    }
    if extra_headers:
        headers.update(extra_headers)
    data = json.dumps(payload, ensure_ascii=False).encode("utf-8") if payload is not None else None
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            raw = resp.read().decode("utf-8")
            return json.loads(raw) if raw else None
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"HTTP {e.code} on {method} {path}: {body}") from e


def main() -> None:
    env = load_env_local()
    sb_url = env.get("NEXT_PUBLIC_SUPABASE_URL") or os.environ.get("NEXT_PUBLIC_SUPABASE_URL", "")
    sb_key = env.get("SUPABASE_SERVICE_ROLE_KEY") or os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
    if not sb_url or not sb_key:
        raise SystemExit("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local")

    leads_by_id: dict[str, dict[str, Any]] = {}
    advisor_campuses: dict[str, Counter[str]] = {}
    advisor_units: dict[str, Counter[str]] = {}
    advisor_names: dict[str, str] = {}
    campaign_stats: dict[str, dict[str, Any]] = {}

    for spec in EXCEL_SPECS:
        fpath = ROOT_DIR / spec["filename"]
        if not fpath.exists():
            print(f"[SKIP] No encontrado: {fpath.name}")
            continue

        wb = openpyxl.load_workbook(fpath, read_only=True, data_only=True)
        ws = wb.active
        rows = list(ws.iter_rows(values_only=True))
        wb.close()

        headers = [clean_str(h) for h in rows[0]]
        idx = {h: i for i, h in enumerate(headers)}

        def col_val(row: tuple[Any, ...], *candidates: str) -> Any:
            for c in candidates:
                i = idx.get(c)
                if i is not None and i < len(row) and row[i] is not None and str(row[i]).strip() != "":
                    return row[i]
            return None

        file_count = 0
        for r in rows[1:]:
            if not any(x is not None and str(x).strip() != "" for x in r):
                continue

            contact_id = clean_str(col_val(r, "Contact Id"))
            if not contact_id:
                continue

            file_count += 1
            first_name = clean_str(col_val(r, "First Name"))
            last_name = clean_str(col_val(r, "Last Name"))
            full_name = f"{first_name} {last_name}".strip() or "Sin nombre"
            phone = clean_str(col_val(r, "Phone"))

            # Note: META ADS TARAPOTO V2 has column G header mistakenly titled 'Cledys Ariana Tanta Richard'
            advisor_name = clean_str(col_val(r, "Assigned To", "Cledys Ariana Tanta Richard"))
            advisor_code = slugify(advisor_name)[:48] if advisor_name else None
            advisor_email = f"{advisor_code.replace('_', '.')}@upeu.edu.pe" if advisor_code else None

            raw_school = clean_str(col_val(r, "🎓 Escuela EAD", "🎓 Escuela profesional"))
            pre_type = clean_str(col_val(r, "🏷️ Tipo de pre"))
            school_label = normalize_school_label(raw_school or pre_type)
            career_code = slugify(school_label) if school_label else None

            modality = clean_str(col_val(r, "📚 Modalidad EAD", "💻 Modalidad de estudio Pre")) or None
            raw_campus = clean_str(col_val(r, "Sede de Interés", "Sede / Escuela"))
            campus_code = normalize_campus(raw_campus)
            unidad = clean_str(col_val(r, "Unidad de interés"))

            utm_source = clean_str(col_val(r, "📘 Fuente UTM")).lower() or None
            utm_medium = clean_str(col_val(r, "📊 Medio UTM")) or None
            utm_campaign = normalize_utm_campaign(clean_str(col_val(r, "🚀 Campaña UTM")))
            utm_content = clean_str(col_val(r, "📄 Contenido UTM")) or None
            utm_term = clean_str(col_val(r, "🏷️ Término UTM")) or None
            first_session = clean_str(col_val(r, "🌐 Origen de la Primera Sesión")) or None
            last_session = clean_str(col_val(r, "🌐 Última Fuente de la Sesión")) or None

            channel_name = (
                "Google Search Ads"
                if (utm_source and "google" in utm_source) or spec["filename"].startswith("PAUTA SEARCH")
                else "Meta Ads (Lead + WhatsApp)"
            )
            platform = "Google Ads" if channel_name.startswith("Google") else "Meta Ads"

            opp_raw = clean_str(col_val(r, "Opportunities"))
            opp = parse_opportunity(opp_raw, spec["default_funnel"], spec["default_funnel_name"])

            created_iso = to_lima_iso(col_val(r, "Created")) or "2026-12-01T09:00:00-05:00"
            updated_iso = to_lima_iso(col_val(r, "Updated", "Last Activity")) or created_iso

            # Only treat Updated as real 1st-response SLA when within 12 hours (<= 720 min)
            # (multi-day gaps in CRM exports reflect later bulk edits, not true 1st response)
            diff_minutes = None
            try:
                c_dt = datetime.fromisoformat(created_iso)
                u_dt = datetime.fromisoformat(updated_iso)
                diff_minutes = (u_dt - c_dt).total_seconds() / 60.0
            except ValueError:
                diff_minutes = None

            first_managed_at = (
                updated_iso
                if (
                    (opp["stage_order"] >= 3 or opp["is_bidirectional"] or opp["is_enrolled"])
                    and diff_minutes is not None
                    and 0 <= diff_minutes <= 720
                )
                else None
            )

            faculty_code = infer_faculty(school_label, utm_campaign or "")

            # Track advisors
            if advisor_code and advisor_name:
                advisor_names[advisor_code] = advisor_name
                advisor_campuses.setdefault(advisor_code, Counter())[campus_code or "lima"] += 1
                advisor_units.setdefault(advisor_code, Counter())[spec["source_tag"]] += 1

            # Track campaigns
            if utm_campaign:
                cs = campaign_stats.setdefault(
                    utm_campaign,
                    {
                        "utm_campaign": utm_campaign,
                        "platform": platform,
                        "funnel_code": opp["funnel_code"],
                        "campuses": Counter(),
                        "leads_count": 0,
                        "enrolled_count": 0,
                    },
                )
                cs["leads_count"] += 1
                if opp["is_enrolled"]:
                    cs["enrolled_count"] += 1
                if campus_code:
                    cs["campuses"][campus_code] += 1

            record = {
                "conecta_lead_id": contact_id,
                "created_at": created_iso,
                "updated_at": updated_iso,
                "funnel_code": opp["funnel_code"],
                "funnel_name": opp["funnel_name"],
                "stage_code": opp["stage_code"],
                "stage_name": opp["stage_name"],
                "stage_order": opp["stage_order"],
                "noa_profiled": opp["noa_profiled"],
                "noa_temperature": opp["noa_temperature"],
                "campus_code": campus_code,
                "faculty_code": faculty_code,
                "career_code": career_code,
                "modality": modality,
                "origin_type": "pauta",
                "channel_name": channel_name,
                "utm_source": utm_source or ("google" if platform == "Google Ads" else "facebook"),
                "utm_medium": utm_medium or ("search" if platform == "Google Ads" else "paid_social"),
                "utm_campaign": utm_campaign,
                "utm_content": utm_content,
                "utm_term": utm_term,
                "first_touch_channel": channel_name,
                "closing_channel": channel_name if opp["is_enrolled"] else None,
                "advisor_email": advisor_email,
                "first_managed_at": first_managed_at,
                "first_response_minutes": None,
                "is_bidirectional": opp["is_bidirectional"],
                "cadence_compliant": True if (opp["is_bidirectional"] or opp["stage_order"] == 1) else False,
                "is_admitted": opp["is_admitted"],
                "is_enrolled": opp["is_enrolled"],
                "exit_status": opp["exit_status"],
                "discard_reason": opp["discard_reason"],
                "raw_payload": {
                    "first_name": first_name,
                    "last_name": last_name,
                    "full_name": full_name,
                    "phone": phone,
                    "school_label": school_label or None,
                    "pre_type": pre_type or None,
                    "modality_label": modality,
                    "unidad_interes": unidad or None,
                    "opportunities_raw": opp_raw,
                    "assigned_to_name": advisor_name or None,
                    "first_session_origin": first_session,
                    "last_session_source": last_session,
                    "source_file": spec["filename"],
                    "source_files": [spec["filename"]],
                    "source_tag": spec["source_tag"],
                },
            }

            if contact_id in leads_by_id:
                existing = leads_by_id[contact_id]
                # Merge richer details without losing previously captured columns
                merged_files = list(
                    dict.fromkeys(
                        existing["raw_payload"]["source_files"] + [spec["filename"]]
                    )
                )
                # Prefer more progressed stage
                if record["stage_order"] > existing["stage_order"]:
                    for k in ("funnel_code", "funnel_name", "stage_code", "stage_name", "stage_order", "is_bidirectional", "is_enrolled", "is_admitted", "noa_profiled", "noa_temperature", "exit_status", "discard_reason", "first_managed_at"):
                        existing[k] = record[k]
                # Fill missing fields from secondary file
                for k in ("campus_code", "faculty_code", "career_code", "modality", "utm_term", "utm_content", "utm_medium", "utm_campaign", "advisor_email"):
                    if not existing.get(k) and record.get(k):
                        existing[k] = record[k]
                for rk in ("school_label", "pre_type", "modality_label", "phone", "assigned_to_name"):
                    if not existing["raw_payload"].get(rk) and record["raw_payload"].get(rk):
                        existing["raw_payload"][rk] = record["raw_payload"][rk]
                existing["raw_payload"]["source_files"] = merged_files
            else:
                leads_by_id[contact_id] = record

        print(f"[READ] {spec['filename']}: {file_count} filas leídas")

    print(f"\nResumen normalizado: {len(leads_by_id)} leads únicos | {len(advisor_names)} asesores reales | {len(campaign_stats)} campañas UTM")

    # 1. Deactivate synthetic demo advisors so only real Excel advisors show in active rankings
    demo_codes = ["carlos", "lucia", "sofia", "valeria", "diego"]
    supabase_request(
        sb_url,
        sb_key,
        "PATCH",
        f"/rest/v1/crm_advisors?code=in.({','.join(demo_codes)})",
        payload={"is_active": False},
    )

    # 2. Upsert real advisors
    advisor_rows = []
    for code, full_name in sorted(advisor_names.items(), key=lambda kv: kv[1]):
        top_campus = advisor_campuses[code].most_common(1)[0][0]
        top_unit = advisor_units[code].most_common(1)[0][0]
        advisor_rows.append(
            {
                "code": code,
                "email": f"{code.replace('_', '.')}@upeu.edu.pe",
                "full_name": full_name,
                "initials": make_initials(full_name),
                "unit_label": f"{top_campus.title()} · {top_unit}",
                "campus_code": top_campus,
                "active_leads": 0,
                "max_leads": 45,
                "avg_first_response_min": 0,
                "cadence_compliance_pct": 100,
                "conversion_pct": 0,
                "is_active": True,
            }
        )

    supabase_request(
        sb_url,
        sb_key,
        "POST",
        "/rest/v1/crm_advisors?on_conflict=code",
        payload=advisor_rows,
        extra_headers={"Prefer": "resolution=merge-duplicates,return=minimal"},
    )
    print(f"[UPSERT] crm_advisors: {len(advisor_rows)} asesores reales cargados")

    # 3. Upsert real UTM campaigns with real Meta Ads Manager USD spend (excluding 2027_1_BRAND_AON & 2027_TacticasInteraccion)
    campaign_rows = []
    for utm_code, cs in sorted(campaign_stats.items(), key=lambda kv: -kv[1]["leads_count"]):
        if utm_code in EXCLUDED_CAMPAIGNS:
            continue
        top_campus = cs["campuses"].most_common(1)[0][0] if cs["campuses"] else None
        pretty_name = f"{cs['platform']} · {utm_code}"
        meta_inv = META_ADS_INVESTMENT_USD.get(utm_code)
        spend_usd = meta_inv["spend_usd"] if meta_inv else 0
        campaign_rows.append(
            {
                "utm_campaign": utm_code,
                "name": pretty_name,
                "platform": cs["platform"],
                "origin_type": "pauta",
                "funnel_code": cs["funnel_code"],
                "campus_code": top_campus,
                "investment_soles": spend_usd,
                "leads_count": cs["leads_count"],
                "enrolled_count": cs["enrolled_count"],
                "estimated_revenue_soles": 0,
                "is_active": True,
            }
        )

    supabase_request(
        sb_url,
        sb_key,
        "POST",
        "/rest/v1/crm_campaigns?on_conflict=utm_campaign",
        payload=campaign_rows,
        extra_headers={"Prefer": "resolution=merge-duplicates,return=minimal"},
    )
    print(f"[UPSERT] crm_campaigns: {len(campaign_rows)} campañas UTM reales cargadas")

    # 4. Upsert all leads in resilient batches of 100 with retries
    all_leads = list(leads_by_id.values())
    batch_size = 100
    for start in range(0, len(all_leads), batch_size):
        batch = all_leads[start : start + batch_size]
        for attempt in range(1, 4):
            try:
                supabase_request(
                    sb_url,
                    sb_key,
                    "POST",
                    "/rest/v1/crm_leads?on_conflict=conecta_lead_id",
                    payload=batch,
                    extra_headers={"Prefer": "resolution=merge-duplicates,return=minimal"},
                )
                break
            except Exception as err:
                if attempt == 3:
                    raise
                print(f"  [RETRY {attempt}/3] batch {start}: {err}")
        done = min(start + batch_size, len(all_leads))
        if done % 500 == 0 or done == len(all_leads):
            print(f"  [UPSERT] crm_leads: {done}/{len(all_leads)}")

    print("\n✅ Importación completa a Supabase finalizada con éxito.")


if __name__ == "__main__":
    main()
