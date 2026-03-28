export type PromoValidationResult = {
  valid: boolean;
  code?: string;
  discount?: number;
  discountAmount?: number;
  description?: string;
  finalAmount?: number;
  message: string;
};

export async function validatePromoCode(
  code: string,
  amount?: number,
): Promise<PromoValidationResult> {
  if (!code || !code.trim()) {
    return {
      valid: false,
      message: "Please enter a promo code",
    };
  }

  try {
    const response = await fetch("/api/promo/validate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        code: code.trim(),
        amount: amount,
      }),
    });

    if (!response.ok) {
      const errorData = (await response.json()) as PromoValidationResult;
      return {
        valid: false,
        message: errorData.message || "Failed to validate promo code",
      };
    }

    return (await response.json()) as PromoValidationResult;
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : "Network error";
    return {
      valid: false,
      message: `Error validating promo code: ${errorMsg}`,
    };
  }
}

// Available demo codes for display
export const DEMO_PROMO_CODES = [
  { code: "GLAM10", discount: 10, description: "10% off - New customer welcome" },
  { code: "LUXURY20", discount: 20, description: "20% off - VIP exclusive" },
  { code: "SPRING15", discount: 15, description: "15% off - Spring collection" },
  { code: "FLASH25", discount: 25, description: "25% off - Flash sale" },
];
