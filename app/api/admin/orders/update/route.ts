import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { sendOrderStatusUpdateEmail } from "../../../../../lib/email";

type UpdateOrderRequest = {
  orderCode: string;
  status: "pending" | "paid" | "processing" | "shipped" | "out_for_delivery" | "delivered";
  trackingNumber?: string;
  trackingNote?: string;
};

const isMissingTrackingColumnError = (message: string) => {
  const normalized = message.toLowerCase();
  return normalized.includes("tracking_number") || normalized.includes("tracking_note");
};

export async function POST(request: Request) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const adminKey = process.env.ADMIN_UPDATE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json(
      { message: "Supabase configuration is missing." },
      { status: 500 },
    );
  }

  // Simple auth check - in production use proper JWT/session auth
  const authHeader = request.headers.get("Authorization") || "";
  const providedKey = authHeader.replace("Bearer ", "");

  if (!adminKey || providedKey !== adminKey) {
    return NextResponse.json(
      { message: "Unauthorized: Invalid or missing admin key." },
      { status: 401 },
    );
  }

  let body: UpdateOrderRequest;
  try {
    body = (await request.json()) as UpdateOrderRequest;
  } catch {
    return NextResponse.json({ message: "Invalid JSON payload." }, { status: 400 });
  }

  const { orderCode, status, trackingNumber, trackingNote } = body;

  if (!orderCode || !status) {
    return NextResponse.json(
      { message: "orderCode and status are required." },
      { status: 400 },
    );
  }

  const validStatuses = ["pending", "paid", "processing", "shipped", "out_for_delivery", "delivered"];
  if (!validStatuses.includes(status)) {
    return NextResponse.json(
      { message: `Invalid status. Must be one of: ${validStatuses.join(", ")}` },
      { status: 400 },
    );
  }

  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  // Prepare update payload
  const updatePayload: Record<string, unknown> = {
    status,
  };

  if (trackingNumber) {
    updatePayload.tracking_number = trackingNumber;
  }

  if (typeof trackingNote === "string") {
    updatePayload.tracking_note = trackingNote.trim();
  }

  // Add timestamp based on status
  if (status === "shipped") {
    updatePayload.shipped_date = new Date().toISOString();
  } else if (status === "out_for_delivery") {
    updatePayload.out_for_delivery_date = new Date().toISOString();
  } else if (status === "delivered") {
    updatePayload.delivered_date = new Date().toISOString();
  }

  const existingOrderResult = await supabase
    .from("orders")
    .select("order_code, customer_name, customer_email, tracking_number, tracking_note")
    .ilike("order_code", orderCode)
    .maybeSingle();

  let existingOrder = existingOrderResult.data;
  let fetchError = existingOrderResult.error;

  if (fetchError && isMissingTrackingColumnError(fetchError.message)) {
    const fallbackResult = await supabase
      .from("orders")
      .select("order_code, customer_name, customer_email")
      .ilike("order_code", orderCode)
      .maybeSingle();

    existingOrder = fallbackResult.data
      ? {
          ...fallbackResult.data,
          tracking_number: null,
          tracking_note: null,
        }
      : null;
    fetchError = fallbackResult.error;
  }

  if (fetchError) {
    return NextResponse.json({ message: fetchError.message }, { status: 400 });
  }

  if (!existingOrder) {
    return NextResponse.json({ message: "Order not found." }, { status: 404 });
  }

  let updateError: { message: string } | null = null;

  const initialUpdate = await supabase
    .from("orders")
    .update(updatePayload)
    .ilike("order_code", orderCode);

  updateError = initialUpdate.error;

  if (updateError && isMissingTrackingColumnError(updateError.message)) {
    const { tracking_number: _trackingNumber, tracking_note: _trackingNote, ...safePayload } = updatePayload;
    const fallbackUpdate = await supabase
      .from("orders")
      .update(safePayload)
      .ilike("order_code", orderCode);
    updateError = fallbackUpdate.error;
  }

  if (updateError) {
    return NextResponse.json({ message: updateError.message }, { status: 400 });
  }

  let emailNotification = "No email sent";
  if (["shipped", "out_for_delivery", "delivered"].includes(status)) {
    const emailResult = await sendOrderStatusUpdateEmail({
      order_code: existingOrder.order_code,
      customer_name: existingOrder.customer_name,
      customer_email: existingOrder.customer_email,
      status,
      tracking_number:
        (typeof updatePayload.tracking_number === "string" ? updatePayload.tracking_number : existingOrder.tracking_number) ?? null,
      tracking_note:
        (typeof updatePayload.tracking_note === "string" ? updatePayload.tracking_note : existingOrder.tracking_note) ?? null,
    });
    emailNotification = emailResult.message;
  }

  return NextResponse.json({
    message: `Order ${orderCode} status updated to ${status}`,
    status,
    emailNotification,
  });
}
