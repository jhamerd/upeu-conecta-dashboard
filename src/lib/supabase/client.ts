import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

let browserClient: SupabaseClient<Database> | null = null;

export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";
  const dataSourceMode = (
    process.env.NEXT_PUBLIC_DATA_SOURCE?.trim().toLowerCase() ?? "auto"
  ) as "auto" | "supabase" | "mock";

  return {
    url,
    anonKey,
    dataSourceMode,
    isConfigured: Boolean(url && anonKey),
  };
}

export function shouldUseSupabase(): boolean {
  const cfg = getSupabaseConfig();
  if (cfg.dataSourceMode === "mock") return false;
  if (cfg.dataSourceMode === "supabase") return cfg.isConfigured;
  return cfg.isConfigured;
}

export function getSupabaseClient(): SupabaseClient<Database> | null {
  const cfg = getSupabaseConfig();
  if (!cfg.isConfigured) {
    return null;
  }

  if (!browserClient) {
    browserClient = createClient<Database>(cfg.url, cfg.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
      realtime: {
        params: {
          eventsPerSecond: 5,
        },
      },
    });
  }

  return browserClient;
}
