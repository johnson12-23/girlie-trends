import { NextResponse } from "next/server";

const PAYSTACK_BASE_URL = "https://api.paystack.co";

export async function GET(request: Request) {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;

  if (!secretKey) {
    return NextResponse.json(
      { message: "Paystack is not configured. Set PAYSTACK_SECRET_KEY in your environment." },
      { status: 500 },
    );
  }

  const { searchParams } = new URL(request.url);
  const reference = searchParams.get("reference")?.trim();

  if (!reference) {
    return NextResponse.json({ message: "reference is required." }, { status: 400 });
  }

  const response = await fetch(`${PAYSTACK_BASE_URL}/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });

  const data = (await response.json()) as {
    status?: boolean;
    message?: string;
    data?: {
      reference?: string;
      status?: string;
      amount?: number;
      currency?: string;
      paid_at?: string | null;
      customer?: {
        email?: string;
      };
    };
  };

  if (!response.ok || !data.status) {
    return NextResponse.json(
      { message: data.message ?? "Failed to verify Paystack transaction." },
      { status: 400 },
    );
  }

  return NextResponse.json({
    reference: data.data?.reference,
    status: data.data?.status,
    amount: data.data?.amount,
    currency: data.data?.currency,
    paidAt: data.data?.paid_at,
    customerEmail: data.data?.customer?.email,
  });
}
