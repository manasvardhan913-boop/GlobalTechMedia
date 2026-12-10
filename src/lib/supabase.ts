import { createBrowserClient } from "@supabase/ssr";

// Public values (safe to include in the browser). Used if the hosting settings are missing or wrong.
const FALLBACK_URL = "https://fjpovcddiuxylvbmzomx.supabase.co";
const FALLBACK_KEY = "sb_publishable_bn3NX63HnCnBMaX3EhC3kQ_A8An3FTI";

const envUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
const envKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();

export const supabaseUrl = /^https:\/\/[a-z0-9]+\.supabase\.co$/.test(envUrl) ? envUrl : FALLBACK_URL;
export const supabaseKey = /^(sb_publishable_|eyJ)/.test(envKey) ? envKey : FALLBACK_KEY;

export function createClient() {
  return createBrowserClient(supabaseUrl, supabaseKey);
}