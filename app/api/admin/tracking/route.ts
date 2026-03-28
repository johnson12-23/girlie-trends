import { NextResponse } from "next/server";
import { getAdminSupabaseClient } from "../_lib";
import { sendOrderStatusUpdateEmail } from "../../../../lib/email";

type TrackingUpdateBody = {
  orderCode?: string;
  status?: "pending" | "processing" | "paid" | "shipped" | "out_for_delivery" | "delivered";
  trackingNumber?: string;
  trackingNote?: string;
};

const isMissingTrackingColumnError = (message: string) => {
  const normalized = message.toLowerCase();
  return normalized.includes("tracking_number") || normalized.includes("tracking_note");
};

export async function PATCH(request: Request) {
  const context = getAdminSupabaseClient(request);
  if (context.errorResponse) {
    return context.errorResponse;
  }

  const { supabase } = context;

  let body: TrackingUpdateBody;
  try {
    body = (await request.json()) as TrackingUpdateBody;
  } catch {
    return NextResponse.json({ message: "Invalid JSON payload." }, { status: 400 });
  }

  const orderCode = body.orderCode?.trim();
  const status = body.status;

  if (!orderCode || !status) {
    return NextResponse.json({ message: "orderCode and status are required." }, { status: 400 });
  }

  const updatePayload: Record<string, unknown> = {
    status,
  };

  if (typeof body.trackingNumber === "string") {
    updatePayload.tracking_number = body.trackingNumber.trim();
  }

  if (typeof body.trackingNote === "string") {
    updatePayload.tracking_note = body.trackingNote.trim();
  }

  if (status === "shipped") {
    updatePayload.shipped_date = new Date().toISOString();
  } else if (status === "out_for_delivery") {
    updatePayload.out_for_delivery_date = new Date().toISOString();
  } else if (status === "delivered") {
    updatePayload.delivered_date = new Date().toISOString();
  }

  const existingOrderResult = await supabase
    .from("orders")
    .select("order_code, customer_name, customer_email, status, tracking_number, tracking_note")
    .ilike("order_code", orderCode)
    .maybeSingle();

  let existingOrder = existingOrderResult.data;
  let fetchError = existingOrderResult.error;

  if (fetchError && isMissingTrackingColumnError(fetchError.message)) {
    const fallbackResult = await supabase
      .from("orders")
      .select("order_code, customer_name, customer_email, status")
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

  return NextResponse.json({ message: "Tracking updated successfully.", emailNotification });
}
