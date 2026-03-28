import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const isValidHttpUrl = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

const hasValidSupabaseConfig =
  Boolean(supabaseAnonKey) && Boolean(supabaseUrl) && isValidHttpUrl(supabaseUrl!);

export const supabase = hasValidSupabaseConfig
  ? createClient(supabaseUrl!, supabaseAnonKey!)
  : null;

if (!hasValidSupabaseConfig && process.env.NODE_ENV !== "production") {
  console.warn(
    "Supabase client was not initialized. Set NEXT_PUBLIC_SUPABASE_URL to a valid http/https URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local."
  );
}
