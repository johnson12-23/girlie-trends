import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const REQUIRED_ORDER_COLUMNS = [
  "id",
  "order_code",
  "customer_name",
  "customer_email",
  "customer_phone",
  "delivery_address",
  "items",
  "subtotal",
  "delivery",
  "tax",
  "total",
  "currency",
  "status",
  "created_at",
  "updated_at",
] as const;

const OPTIONAL_ORDER_COLUMNS = [
  "tracking_number",
  "shipped_date",
  "out_for_delivery_date",
  "delivered_date",
] as const;

type SchemaTableRow = {
  table_name: string;
};

type SchemaColumnRow = {
  column_name: string;
};

export async function GET(request: Request) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const adminKey = process.env.ADMIN_UPDATE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json({ message: "Supabase configuration is missing." }, { status: 500 });
  }

  const authHeader = request.headers.get("Authorization") || "";
  const providedKey = authHeader.replace("Bearer ", "");

  if (!adminKey || providedKey !== adminKey) {
    return NextResponse.json({ message: "Unauthorized: Invalid or missing admin key." }, { status: 401 });
  }

  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const tableCheck = await supabase
    .schema("information_schema")
    .from("tables")
    .select("table_name")
    .eq("table_schema", "public")
    .eq("table_name", "orders")
    .maybeSingle<SchemaTableRow>();

  if (tableCheck.error) {
    return NextResponse.json(
      {
        message: "Failed to inspect orders table.",
        error: tableCheck.error.message,
      },
      { status: 400 },
    );
  }

  if (!tableCheck.data) {
    return NextResponse.json(
      {
        healthy: false,
        tableExists: false,
        missingRequiredColumns: REQUIRED_ORDER_COLUMNS,
        missingOptionalColumns: OPTIONAL_ORDER_COLUMNS,
        message: "public.orders table does not exist. Run supabase/orders.sql and refresh schema cache.",
        suggestions: [
          "Run supabase/orders.sql in Supabase SQL Editor",
          "Run: NOTIFY pgrst, 'reload schema';",
        ],
      },
      { status: 200 },
    );
  }

  const columnsCheck = await supabase
    .schema("information_schema")
    .from("columns")
    .select("column_name")
    .eq("table_schema", "public")
    .eq("table_name", "orders")
    .returns<SchemaColumnRow[]>();

  if (columnsCheck.error) {
    return NextResponse.json(
      {
        message: "Failed to inspect orders columns.",
        error: columnsCheck.error.message,
      },
      { status: 400 },
    );
  }

  const existingColumns = new Set((columnsCheck.data ?? []).map((row) => row.column_name));

  const missingRequiredColumns = REQUIRED_ORDER_COLUMNS.filter((columnName) => !existingColumns.has(columnName));
  const missingOptionalColumns = OPTIONAL_ORDER_COLUMNS.filter((columnName) => !existingColumns.has(columnName));

  return NextResponse.json(
    {
      healthy: missingRequiredColumns.length === 0,
      tableExists: true,
      missingRequiredColumns,
      missingOptionalColumns,
      presentColumns: Array.from(existingColumns).sort(),
      message:
        missingRequiredColumns.length === 0
          ? "orders schema is healthy for checkout."
          : "orders schema is missing required columns for checkout.",
      suggestions:
        missingRequiredColumns.length === 0
          ? ["Schema is ready. No action required."]
          : [
              "Run supabase/orders.sql in Supabase SQL Editor",
              "Run: ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS customer_phone text;",
              "Run: NOTIFY pgrst, 'reload schema';",
            ],
    },
    { status: 200 },
  );
}
