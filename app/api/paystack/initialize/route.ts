import { NextResponse } from "next/server";

const PAYSTACK_BASE_URL = "https://api.paystack.co";

type InitializeRequest = {
  email?: string;
  amount?: number;
  callbackUrl?: string;
  channels?: string[];
  metadata?: Record<string, unknown>;
};

export async function POST(request: Request) {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;

  if (!secretKey) {
    return NextResponse.json(
      { message: "Paystack is not configured. Set PAYSTACK_SECRET_KEY in your environment." },
      { status: 500 },
    );
  }

  let body: InitializeRequest;
  try {
    body = (await request.json()) as InitializeRequest;
  } catch {
    return NextResponse.json({ message: "Invalid JSON payload." }, { status: 400 });
  }

  const email = body.email?.trim();
  const callbackUrl = body.callbackUrl?.trim();
  const amount = Number(body.amount ?? 0);

  if (!email || !callbackUrl || !Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json(
      { message: "email, callbackUrl, and amount are required." },
      { status: 400 },
    );
  }

  const channels = Array.isArray(body.channels)
    ? body.channels.filter((value) => typeof value === "string" && value.length > 0)
    : undefined;

  const amountKobo = Math.round(amount * 100);

  const response = await fetch(`${PAYSTACK_BASE_URL}/transaction/initialize`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      amount: amountKobo,
      callback_url: callbackUrl,
      channels,
      metadata: body.metadata ?? {},
    }),
    cache: "no-store",
  });

  const data = (await response.json()) as {
    status?: boolean;
    message?: string;
    data?: {
      authorization_url?: string;
      access_code?: string;
      reference?: string;
    };
  };

  if (!response.ok || !data.status || !data.data?.authorization_url || !data.data.reference) {
    return NextResponse.json(
      { message: data.message ?? "Failed to initialize Paystack transaction." },
      { status: 400 },
    );
  }

  return NextResponse.json({
    authorizationUrl: data.data.authorization_url,
    accessCode: data.data.access_code,
    reference: data.data.reference,
  });
}
