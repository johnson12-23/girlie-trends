import { NextResponse } from "next/server";
import { getAdminSupabaseClient } from "../_lib";

type OrderRow = {
  order_code: string;
  customer_name: string;
  customer_email: string;
  total: number;
  status: string;
  created_at: string;
};

type MessageRow = {
  id: string;
  name: string;
  email: string;
  message: string;
  is_read: boolean;
  created_at: string;
};

export async function GET(request: Request) {
  const context = getAdminSupabaseClient(request);
  if (context.errorResponse) {
    return context.errorResponse;
  }

  const { supabase } = context;

  const ordersResult = await supabase
    .from("orders")
    .select("order_code, customer_name, customer_email, total, status, created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  if (ordersResult.error) {
    return NextResponse.json({ message: ordersResult.error.message }, { status: 400 });
  }

  const messagesResult = await supabase
    .from("messages")
    .select("id, name, email, message, is_read, created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  const orders = (ordersResult.data ?? []) as OrderRow[];
  const messages = ((messagesResult.data ?? []) as MessageRow[]) || [];

  const stats = {
    totalOrders: orders.length,
    pendingOrders: orders.filter((order) => ["pending", "pending_payment", "paid"].includes(order.status)).length,
    shippedOrders: orders.filter((order) => ["shipped", "out_for_delivery"].includes(order.status)).length,
    deliveredOrders: orders.filter((order) => order.status === "delivered").length,
    totalCustomers: new Set(orders.map((order) => order.customer_email.toLowerCase())).size,
    newMessages: messages.filter((message) => !message.is_read).length,
  };

  return NextResponse.json({
    stats,
    recentOrders: orders.slice(0, 8),
    recentMessages: messages.slice(0, 8),
    messagesError: messagesResult.error?.message ?? null,
  });
}
