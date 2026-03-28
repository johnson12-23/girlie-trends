import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { sendOrderConfirmationEmail } from "../../../../lib/email";

const PAYSTACK_BASE_URL = "https://api.paystack.co";

type FinalizePayload = {
  order_code: string;
  customer_name: string;
  customer_email: string;
  customer_phone?: string;
  delivery_address: string;
  items: unknown;
  subtotal: number;
  delivery: number;
  tax: number;
  total: number;
  currency: string;
  status: string;
};

type FinalizeRequest = {
  reference?: string;
  payload?: FinalizePayload;
};

const isMissingCustomerPhoneColumnError = (message: string) => {
  const normalized = message.toLowerCase();
  return normalized.includes("customer_phone") && normalized.includes("schema cache");
};

export async function POST(request: Request) {
  const paystackSecret = process.env.PAYSTACK_SECRET_KEY;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!paystackSecret) {
    return NextResponse.json({ message: "PAYSTACK_SECRET_KEY is not configured." }, { status: 500 });
  }

  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json(
      { message: "Supabase server configuration is missing. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY." },
      { status: 500 },
    );
  }

  let body: FinalizeRequest;
  try {
    body = (await request.json()) as FinalizeRequest;
  } catch {
    return NextResponse.json({ message: "Invalid JSON payload." }, { status: 400 });
  }

  const reference = body.reference?.trim();
  const payload = body.payload;

  if (!reference || !payload) {
    return NextResponse.json({ message: "reference and payload are required." }, { status: 400 });
  }

  if (!payload.order_code || !payload.customer_email || !Number.isFinite(payload.total) || payload.total <= 0) {
    return NextResponse.json({ message: "Invalid order payload." }, { status: 400 });
  }

  const verifyResponse = await fetch(`${PAYSTACK_BASE_URL}/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: {
      Authorization: `Bearer ${paystackSecret}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });

  const verifyData = (await verifyResponse.json()) as {
    status?: boolean;
    message?: string;
    data?: {
      reference?: string;
      status?: string;
      amount?: number;
      customer?: {
        email?: string;
      };
    };
  };

  if (!verifyResponse.ok || !verifyData.status || !verifyData.data) {
    return NextResponse.json(
      { message: verifyData.message ?? "Failed to verify Paystack transaction." },
      { status: 400 },
    );
  }

  if (verifyData.data.reference !== reference) {
    return NextResponse.json({ message: "Payment reference mismatch." }, { status: 400 });
  }

  if (verifyData.data.status !== "success") {
    return NextResponse.json({ message: "Payment is not successful." }, { status: 400 });
  }

  const expectedAmountKobo = Math.round(payload.total * 100);
  if (verifyData.data.amount !== expectedAmountKobo) {
    return NextResponse.json({ message: "Payment amount mismatch." }, { status: 400 });
  }

  const paidEmail = verifyData.data.customer?.email?.trim().toLowerCase();
  const orderEmail = payload.customer_email.trim().toLowerCase();
  if (!paidEmail || paidEmail !== orderEmail) {
    return NextResponse.json({ message: "Customer email mismatch during payment verification." }, { status: 400 });
  }

  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const orderData = {
    ...payload,
    status: "paid",
  };

  const initialWrite = await supabase
    .from("orders")
    .upsert(orderData, { onConflict: "order_code", ignoreDuplicates: false });

  let writeError = initialWrite.error;

  if (writeError && isMissingCustomerPhoneColumnError(writeError.message)) {
    const { customer_phone: _customerPhone, ...orderDataWithoutPhone } = orderData;

    const retryWrite = await supabase
      .from("orders")
      .upsert(orderDataWithoutPhone, { onConflict: "order_code", ignoreDuplicates: false });

    writeError = retryWrite.error;
  }

  if (writeError) {
    return NextResponse.json({ message: writeError.message }, { status: 400 });
  }

  // Send order confirmation email (non-blocking)
  const emailResult = await sendOrderConfirmationEmail({
    order_code: payload.order_code,
    customer_name: payload.customer_name,
    customer_email: payload.customer_email,
    delivery_address: payload.delivery_address,
    items: payload.items as Array<{
      id: number;
      name: string;
      price: number;
      quantity: number;
      size?: string;
      color?: string;
    }>,
    subtotal: payload.subtotal,
    delivery: payload.delivery,
    tax: payload.tax,
    total: payload.total,
    currency: payload.currency,
    created_at: new Date().toISOString(),
  });

  return NextResponse.json({
    message: "Payment verified and order finalized.",
    orderCode: payload.order_code,
    emailNotification: emailResult.message,
  });
}
