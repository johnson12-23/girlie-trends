import { NextResponse } from "next/server";
import { getAdminSupabaseClient } from "../_lib";

type OrderProjection = {
  customer_name: string;
  customer_email: string;
  total: number;
  created_at: string;
  order_code: string;
};

export async function GET(request: Request) {
  const context = getAdminSupabaseClient(request);
  if (context.errorResponse) {
    return context.errorResponse;
  }

  const { supabase } = context;

  const { data, error } = await supabase
    .from("orders")
    .select("customer_name, customer_email, total, created_at, order_code")
    .order("created_at", { ascending: false })
    .limit(1000);

  if (error) {
    return NextResponse.json({ message: error.message }, { status: 400 });
  }

  const map = new Map<string, {
    name: string;
    email: string;
    ordersCount: number;
    totalSpent: number;
    lastOrder: string;
    orderCodes: string[];
  }>();

  ((data ?? []) as OrderProjection[]).forEach((order) => {
    const key = order.customer_email.toLowerCase();
    const existing = map.get(key);

    if (!existing) {
      map.set(key, {
        name: order.customer_name,
        email: order.customer_email,
        ordersCount: 1,
        totalSpent: Number(order.total) || 0,
        lastOrder: order.created_at,
        orderCodes: [order.order_code],
      });
      return;
    }

    existing.ordersCount += 1;
    existing.totalSpent += Number(order.total) || 0;
    if (new Date(order.created_at).getTime() > new Date(existing.lastOrder).getTime()) {
      existing.lastOrder = order.created_at;
    }
    existing.orderCodes.push(order.order_code);
  });

  const customers = Array.from(map.values()).sort(
    (a, b) => new Date(b.lastOrder).getTime() - new Date(a.lastOrder).getTime(),
  );

  return NextResponse.json({ customers });
}
