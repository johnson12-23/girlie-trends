import { NextResponse } from "next/server";

// Promo codes configuration
// In production, these should be in a database with expiry dates and usage limits
const PROMO_CODES: Record<string, { discount: number; description: string }> = {
  GLAM10: {
    discount: 10,
    description: "10% off - New customer welcome",
  },
  LUXURY20: {
    discount: 20,
    description: "20% off - VIP exclusive",
  },
  SPRING15: {
    discount: 15,
    description: "15% off - Spring collection",
  },
  FLASH25: {
    discount: 25,
    description: "25% off - Flash sale",
  },
};

type ValidateRequest = {
  code?: string;
  amount?: number;
};

type ValidateResponse = {
  valid: boolean;
  code?: string;
  discount?: number;
  discountAmount?: number;
  description?: string;
  finalAmount?: number;
  message: string;
};

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as ValidateRequest;

    if (!body.code) {
      return NextResponse.json<ValidateResponse>(
        { valid: false, message: "Promo code is required." },
        { status: 400 },
      );
    }

    const code = body.code.trim().toUpperCase();

    // Check if code exists
    const promoCode = PROMO_CODES[code];
    if (!promoCode) {
      return NextResponse.json<ValidateResponse>(
        { valid: false, message: "This promo code is invalid or has expired." },
        { status: 400 },
      );
    }

    // If amount is provided, calculate discount
    let discountAmount: number | undefined;
    let finalAmount: number | undefined;

    if (body.amount && body.amount > 0) {
      discountAmount = Math.round((body.amount * promoCode.discount) / 100 * 100) / 100;
      finalAmount = Math.max(0, body.amount - discountAmount);
    }

    return NextResponse.json<ValidateResponse>({
      valid: true,
      code,
      discount: promoCode.discount,
      discountAmount,
      description: promoCode.description,
      finalAmount,
      message: `Promo code "${code}" applied successfully!`,
    });
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : "Invalid request";
    return NextResponse.json<ValidateResponse>(
      { valid: false, message: `Validation error: ${errorMsg}` },
      { status: 400 },
    );
  }
}
