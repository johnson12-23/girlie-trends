import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const ADMIN_KEY_HEADER = "Authorization";

export const getAdminSupabaseClient = (request: Request) => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const adminKey = process.env.ADMIN_UPDATE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return {
      errorResponse: NextResponse.json({ message: "Supabase configuration is missing." }, { status: 500 }),
    };
  }

  const authHeader = request.headers.get(ADMIN_KEY_HEADER) || "";
  const providedKey = authHeader.replace("Bearer ", "").trim();

  if (!adminKey || providedKey !== adminKey) {
    return {
      errorResponse: NextResponse.json({ message: "Unauthorized: Invalid or missing admin key." }, { status: 401 }),
    };
  }

  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return { supabase };
};
