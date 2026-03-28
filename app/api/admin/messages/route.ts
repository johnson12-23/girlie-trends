import { NextResponse } from "next/server";
import { getAdminSupabaseClient } from "../_lib";

export async function GET(request: Request) {
  const context = getAdminSupabaseClient(request);
  if (context.errorResponse) {
    return context.errorResponse;
  }

  const { supabase } = context;

  const { data, error } = await supabase
    .from("messages")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(300);

  if (error) {
    return NextResponse.json({ message: error.message }, { status: 400 });
  }

  return NextResponse.json({ messages: data ?? [] });
}
