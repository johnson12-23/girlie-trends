import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

type Params = {
  params: {
    orderCode: string;
  };
};

export async function GET(_request: Request, { params }: Params) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json(
      { message: "Supabase server configuration is missing." },
      { status: 500 },
    );
  }

  const rawCode = params.orderCode?.trim();
  if (!rawCode) {
    return NextResponse.json({ message: "orderCode is required." }, { status: 400 });
  }

  const normalizedCode = rawCode.toUpperCase();

  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .ilike("order_code", normalizedCode)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ message: error.message }, { status: 400 });
  }

  if (!data) {
    return NextResponse.json({ message: "Order not found." }, { status: 404 });
  }

  return NextResponse.json({ order: data });
}
