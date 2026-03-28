type OrderData = {
  order_code: string;
  customer_name: string;
  customer_email: string;
  delivery_address: string;
  items: Array<{
    id: number;
    name: string;
    price: number;
    quantity: number;
    size?: string;
    color?: string;
  }>;
  subtotal: number;
  delivery: number;
  tax: number;
  total: number;
  currency: string;
  created_at: string;
};

type StatusUpdateEmailData = {
  order_code: string;
  customer_name: string;
  customer_email: string;
  status: string;
  tracking_number?: string | null;
  tracking_note?: string | null;
};

const generateOrderConfirmationHTML = (order: OrderData): string => {
  const formatCurrency = (amount: number) => `${order.currency} ${amount.toFixed(2)}`;
  const itemsHTML = order.items
    .map(
      (item) =>
        `
    <tr>
      <td style="padding: 12px; border-bottom: 1px solid #f0f0f0; font-family: 'Montserrat', sans-serif;">
        <strong style="color: #2d2d2d;">${item.name}</strong>
        ${item.size ? `<br><small style="color: #6a625a;">Size: ${item.size}</small>` : ""}
        ${item.color ? `<br><small style="color: #6a625a;">Color: ${item.color}</small>` : ""}
      </td>
      <td style="padding: 12px; border-bottom: 1px solid #f0f0f0; text-align: center; font-family: 'Montserrat', sans-serif; color: #2d2d2d;">
        ${item.quantity}
      </td>
      <td style="padding: 12px; border-bottom: 1px solid #f0f0f0; text-align: right; font-family: 'Montserrat', sans-serif; color: #2d2d2d;">
        ${formatCurrency(item.price * item.quantity)}
      </td>
    </tr>
  `,
    )
    .join("");

  const orderDate = new Date(order.created_at).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body {
      font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      line-height: 1.6;
      color: #2d2d2d;
      margin: 0;
      padding: 0;
      background: linear-gradient(135deg, #f9f7f2 0%, #ffffff 100%);
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background: white;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
    }
    .header {
      background: linear-gradient(135deg, #2d2d2d 0%, #4a4a4a 100%);
      color: white;
      padding: 40px 20px;
      text-align: center;
    }
    .header h1 {
      margin: 0;
      font-size: 28px;
      font-weight: 700;
    }
    .content {
      padding: 40px 20px;
    }
    .section {
      margin-bottom: 30px;
    }
    .section-title {
      font-size: 16px;
      font-weight: 700;
      color: #2d2d2d;
      margin-bottom: 15px;
      border-bottom: 2px solid #c18c72;
      padding-bottom: 10px;
    }
    .info-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 10px;
      font-size: 14px;
    }
    .info-label {
      color: #6a625a;
      font-weight: 600;
    }
    .info-value {
      color: #2d2d2d;
      font-weight: 500;
    }
    .order-code {
      background: #f9f7f2;
      padding: 15px;
      border-radius: 8px;
      margin-bottom: 20px;
      text-align: center;
    }
    .order-code-label {
      color: #6a625a;
      font-size: 12px;
      text-transform: uppercase;
      margin-bottom: 5px;
    }
    .order-code-value {
      font-size: 20px;
      font-weight: 700;
      color: #c18c72;
      font-family: 'Courier New', monospace;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 20px;
    }
    th {
      background: #f9f7f2;
      padding: 12px;
      text-align: left;
      font-weight: 600;
      color: #2d2d2d;
      border-bottom: 2px solid #e0e0e0;
    }
    .pricing-table {
      margin-top: 20px;
    }
    .pricing-row {
      display: flex;
      justify-content: space-between;
      padding: 10px 0;
      border-bottom: 1px solid #f0f0f0;
      font-size: 14px;
    }
    .pricing-row.total {
      border-bottom: 2px solid #c18c72;
      padding: 15px 0;
      font-size: 18px;
      font-weight: 700;
      color: #c18c72;
    }
    .pricing-label {
      color: #6a625a;
    }
    .pricing-value {
      color: #2d2d2d;
      font-weight: 600;
    }
    .cta-button {
      display: inline-block;
      background: #2d2d2d;
      color: white;
      padding: 12px 30px;
      border-radius: 8px;
      text-decoration: none;
      font-weight: 600;
      text-align: center;
      margin-top: 20px;
    }
    .footer {
      background: #f9f7f2;
      padding: 20px;
      text-align: center;
      font-size: 12px;
      color: #6a625a;
      border-top: 1px solid #e0e0e0;
    }
    .divider {
      height: 1px;
      background: #e0e0e0;
      margin: 20px 0;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>✨ Order Confirmed</h1>
      <p style="margin: 10px 0 0 0; opacity: 0.9;">Thank you for your purchase!</p>
    </div>

    <div class="content">
      <p style="margin-top: 0;">Hi <strong>${order.customer_name}</strong>,</p>
      <p>We've received your order and your payment has been confirmed. Your items will be carefully packaged and shipped to your delivery address shortly.</p>

      <div class="order-code">
        <div class="order-code-label">Your Order Code</div>
        <div class="order-code-value">${order.order_code}</div>
      </div>

      <div class="section">
        <div class="section-title">📦 Order Details</div>
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th style="text-align: center;">Qty</th>
              <th style="text-align: right;">Price</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHTML}
          </tbody>
        </table>

        <div class="pricing-table">
          <div class="pricing-row">
            <span class="pricing-label">Subtotal</span>
            <span class="pricing-value">${formatCurrency(order.subtotal)}</span>
          </div>
          <div class="pricing-row">
            <span class="pricing-label">Delivery</span>
            <span class="pricing-value">${formatCurrency(order.delivery)}</span>
          </div>
          <div class="pricing-row">
            <span class="pricing-label">Tax</span>
            <span class="pricing-value">${formatCurrency(order.tax)}</span>
          </div>
          <div class="pricing-row total">
            <span>Total</span>
            <span>${formatCurrency(order.total)}</span>
          </div>
        </div>
      </div>

      <div class="section">
        <div class="section-title">🚚 Delivery Information</div>
        <div class="info-row">
          <span class="info-label">Address:</span>
          <span class="info-value">${order.delivery_address}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Estimated Delivery:</span>
          <span class="info-value">2-5 business days</span>
        </div>
        <p style="font-size: 13px; color: #6a625a; margin-top: 10px;">You'll receive a tracking number via email once your order ships.</p>
      </div>

      <div class="divider"></div>

      <div style="text-align: center;">
        <a href="${process.env.NEXT_PUBLIC_SITE_URL || "https://girlie-trends.vercel.app"}/orders/${order.order_code}" class="cta-button">
          View Your Order
        </a>
      </div>

      <p style="text-align: center; margin-top: 30px; font-size: 13px; color: #6a625a;">
        Have questions? Contact us at support@girlietrends.com
      </p>
    </div>

    <div class="footer">
      <p style="margin: 0 0 10px 0;">Girlie Trends © 2024 | All rights reserved.</p>
      <p style="margin: 0;">Fashion that makes you feel fabulous, delivered with love.</p>
    </div>
  </div>
</body>
</html>
  `;
};

export async function sendOrderConfirmationEmail(order: OrderData): Promise<{ success: boolean; message: string }> {
  const resendApiKey = process.env.RESEND_API_KEY;

  // If no API key is configured, log and return success with message
  if (!resendApiKey) {
    console.log(
      "[Email] Resend API key not configured. Skipping email send. Configure RESEND_API_KEY to enable email notifications.",
    );
    return {
      success: true,
      message: "Email service not configured (Resend API key not set)",
    };
  }

  try {
    const html = generateOrderConfirmationHTML(order);

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "orders@girlietrends.com",
        to: order.customer_email,
        subject: `Order Confirmed - ${order.order_code} | Girlie Trends`,
        html,
        reply_to: "support@girlietrends.com",
      }),
    });

    const data = (await response.json()) as { id?: string; error?: string };

    if (!response.ok || data.error) {
      console.error("[Email] Failed to send confirmation email:", data.error || "Unknown error");
      return {
        success: false,
        message: data.error || "Failed to send confirmation email",
      };
    }

    console.log(`[Email] Confirmation email sent to ${order.customer_email} (ID: ${data.id})`);
    return {
      success: true,
      message: "Confirmation email sent successfully",
    };
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : "Unknown error";
    console.error("[Email] Error sending confirmation email:", errorMsg);
    return {
      success: false,
      message: errorMsg,
    };
  }
}

const generateStatusUpdateHTML = (order: StatusUpdateEmailData): string => {
  const readableStatus = order.status.replace(/_/g, " ");
  const statusUpper = readableStatus.toUpperCase();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://girlie-trends.vercel.app";

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: 'Montserrat', sans-serif; background:#f9f7f2; margin:0; padding:24px; color:#2d2d2d;">
  <div style="max-width:600px; margin:0 auto; background:#fff; border-radius:12px; overflow:hidden; border:1px solid #eee;">
    <div style="background:#2d2d2d; color:#fff; padding:24px; text-align:center;">
      <h1 style="margin:0; font-size:24px;">Order Status Updated</h1>
    </div>
    <div style="padding:24px;">
      <p>Hi <strong>${order.customer_name}</strong>,</p>
      <p>Your order <strong>${order.order_code}</strong> status is now:</p>
      <p style="display:inline-block; padding:10px 14px; background:#f5eee9; color:#a67558; border-radius:999px; font-weight:700; letter-spacing:0.06em;">${statusUpper}</p>
      ${order.tracking_number ? `<p style="margin-top:18px;"><strong>Tracking Number:</strong> ${order.tracking_number}</p>` : ""}
      ${order.tracking_note ? `<p><strong>Tracking Note:</strong> ${order.tracking_note}</p>` : ""}
      <p style="margin-top:22px;">
        <a href="${siteUrl}/orders/${order.order_code}" style="display:inline-block; background:#2d2d2d; color:#fff; text-decoration:none; padding:12px 20px; border-radius:8px;">Track Your Order</a>
      </p>
      <p style="margin-top:24px; color:#6a625a; font-size:13px;">Need help? Contact support@girlietrends.com.</p>
    </div>
  </div>
</body>
</html>
`;
};

export async function sendOrderStatusUpdateEmail(order: StatusUpdateEmailData): Promise<{ success: boolean; message: string }> {
  const resendApiKey = process.env.RESEND_API_KEY;

  if (!resendApiKey) {
    return {
      success: true,
      message: "Email service not configured (Resend API key not set)",
    };
  }

  try {
    const html = generateStatusUpdateHTML(order);

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "orders@girlietrends.com",
        to: order.customer_email,
        subject: `Order Update - ${order.order_code} is now ${order.status.replace(/_/g, " ")}`,
        html,
        reply_to: "support@girlietrends.com",
      }),
    });

    const data = (await response.json()) as { id?: string; error?: string };

    if (!response.ok || data.error) {
      return {
        success: false,
        message: data.error || "Failed to send status update email",
      };
    }

    return {
      success: true,
      message: "Status update email sent successfully",
    };
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
