import { NextResponse } from "next/server";
import { getAdminSupabaseClient } from "../_lib";

export async function GET(request: Request) {
  const context = getAdminSupabaseClient(request);
  if (context.errorResponse) {
    return context.errorResponse;
  }

  const { supabase } = context;
  const { searchParams } = new URL(request.url);

  const status = searchParams.get("status")?.trim();
  const search = searchParams.get("search")?.trim().toLowerCase();

  let query = supabase
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(300);

  if (status && status !== "all") {
    query = query.eq("status", status);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ message: error.message }, { status: 400 });
  }

  const rows = data ?? [];
  const filteredRows = !search
    ? rows
    : rows.filter((row) =>
        String(row.order_code).toLowerCase().includes(search) ||
        String(row.customer_name).toLowerCase().includes(search) ||
        String(row.customer_email).toLowerCase().includes(search),
      );

  return NextResponse.json({ orders: filteredRows });
}
