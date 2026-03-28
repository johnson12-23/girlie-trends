"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "../../../lib/supabase";

type OrderDetails = {
  order_code: string;
  customer_name: string;
  customer_email: string;
  customer_phone?: string;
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
  status: "pending" | "paid" | "processing" | "shipped" | "out_for_delivery" | "delivered" | "pending_local";
  tracking_number?: string;
  shipped_date?: string;
  out_for_delivery_date?: string;
  delivered_date?: string;
  created_at: string;
  updated_at?: string;
};

const formatCurrency = (amount: number) => `GHS ${amount.toFixed(2)}`;

const getStatusColor = (status: string) => {
  switch (status) {
    case "pending":
    case "pending_local":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "paid":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "processing":
      return "bg-indigo-50 text-indigo-700 border-indigo-200";
    case "shipped":
      return "bg-purple-50 text-purple-700 border-purple-200";
    case "out_for_delivery":
      return "bg-cyan-50 text-cyan-700 border-cyan-200";
    case "delivered":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    default:
      return "bg-gray-50 text-gray-700 border-gray-200";
  }
};

const getStatusLabel = (status: string) => {
  switch (status) {
    case "pending":
    case "pending_local":
      return "Awaiting Payment";
    case "paid":
      return "Payment Confirmed";
    case "processing":
      return "Preparing to Ship";
    case "shipped":
      return "Shipped";
    case "out_for_delivery":
      return "Out for Delivery";
    case "delivered":
      return "Delivered";
    default:
      return "Unknown";
  }
};

export default function OrderDetailsPage() {
  const params = useParams();
  const orderCode = params?.orderCode as string;
  const normalizedOrderCode = useMemo(() => orderCode?.trim().toUpperCase(), [orderCode]);
  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null);
  const [liveSyncState, setLiveSyncState] = useState<"connecting" | "live" | "offline">("connecting");

  const fetchOrder = useCallback(async () => {
    if (!normalizedOrderCode) {
      setError("Order code not found");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(`/api/orders/${encodeURIComponent(normalizedOrderCode)}`, {
        cache: "no-store",
      });

      const payload = (await response.json()) as {
        message?: string;
        order?: OrderDetails;
      };

      if (!response.ok) {
        throw new Error(payload.message ?? "Failed to fetch order");
      }

      if (!payload.order) {
        setError("Order not found. Please check your order code.");
        setLoading(false);
        return;
      }

      setOrder(payload.order);
      setError(null);
      setLastUpdatedAt(new Date());
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "Failed to fetch order";
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  }, [normalizedOrderCode]);

  useEffect(() => {
    void fetchOrder();

    const interval = window.setInterval(() => {
      void fetchOrder();
    }, 15000);

    return () => {
      window.clearInterval(interval);
    };
  }, [fetchOrder]);

  useEffect(() => {
    const supabaseClient = supabase;

    if (!supabaseClient || !normalizedOrderCode) {
      setLiveSyncState("offline");
      return;
    }

    setLiveSyncState("connecting");

    const channel = supabaseClient
      .channel(`order-live-${normalizedOrderCode}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "orders" },
        (payload) => {
          const updatedOrderCode = String((payload.new as { order_code?: string })?.order_code || "").toUpperCase();
          if (updatedOrderCode === normalizedOrderCode) {
            void fetchOrder();
          }
        },
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          setLiveSyncState("live");
          return;
        }

        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          setLiveSyncState("offline");
        }
      });

    return () => {
      void supabaseClient.removeChannel(channel);
    };
  }, [fetchOrder, normalizedOrderCode]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#f9f7f2] to-white flex items-center justify-center px-4">
        <div className="text-center">
          <div className="inline-block mb-4">
            <div className="w-12 h-12 border-4 border-[#c18c72]/20 border-t-[#c18c72] rounded-full animate-spin"></div>
          </div>
          <p className="text-[#2d2d2d] font-montserrat text-lg font-medium">Loading order details...</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#f9f7f2] to-white flex items-center justify-center px-4">
        <div className="max-w-md text-center">
          <div className="mb-4">
            <svg
              className="w-16 h-16 mx-auto text-[#d4a574]/40"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M12 8v4m0 4v.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <h1 className="text-2xl font-playfair text-[#2d2d2d] mb-2">Order Not Found</h1>
          <p className="text-[#6a625a] font-montserrat mb-2">
            {error || "We couldn't find an order with this code."}
          </p>
          <p className="text-sm text-[#6a625a] font-montserrat mb-6">
            {orderCode}
          </p>

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6 text-left">
            <p className="text-sm text-amber-900 font-montserrat font-semibold mb-2">💡 Troubleshooting Tips:</p>
            <ul className="text-xs text-amber-800 font-montserrat space-y-1 list-disc list-inside">
              <li>Check that the order code is correct (format: GT-XXXXXXXXX)</li>
              <li>Orders appear within 5-10 minutes of payment confirmation</li>
              <li>The order code is case-insensitive</li>
              <li>Check your confirmation email for the exact order code</li>
            </ul>
          </div>

          <div className="flex flex-col gap-3">
            <Link
              href="/orders"
              className="inline-block px-6 py-3 bg-[#2d2d2d] text-white rounded-lg font-montserrat font-medium hover:bg-[#1a1a1a] transition-colors text-center"
            >
              Search Again
            </Link>
            <Link
              href="/shop"
              className="inline-block px-6 py-3 border-2 border-[#c18c72] text-[#c18c72] rounded-lg font-montserrat font-medium hover:bg-[#c18c72]/5 transition-colors text-center"
            >
              Return to Shop
            </Link>
            <Link
              href="/contact"
              className="text-[#c18c72] hover:text-[#a67558] font-montserrat text-sm text-center"
            >
              Contact Support
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f9f7f2] to-white py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Link href="/orders" className="text-[#c18c72] hover:text-[#a67558] font-montserrat text-sm mb-4 inline-block">
            ← Back to Order Search
          </Link>
          <h1 className="text-4xl font-playfair text-[#2d2d2d] mb-2">Order Details</h1>
          <p className="text-[#6a625a] font-montserrat">Order Code: {order.order_code}</p>
        </div>

        {/* Status Badge */}
        <div className="mb-8">
          <span
            className={`inline-block px-4 py-2 rounded-full border font-montserrat text-sm font-medium ${getStatusColor(
              order.status,
            )}`}
          >
            {getStatusLabel(order.status)}
          </span>

          <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-[#2d2d2d]/12 bg-white/70 px-3 py-1.5">
            <span
              className={`h-2 w-2 rounded-full ${
                liveSyncState === "live"
                  ? "bg-emerald-500"
                  : liveSyncState === "connecting"
                  ? "bg-amber-400"
                  : "bg-[#6a625a]"
              }`}
            />
            <p className="font-montserrat text-[11px] text-[#6a625a]">
              {liveSyncState === "live" ? "Live sync active" : liveSyncState === "connecting" ? "Connecting live sync" : "Live sync offline (15s refresh active)"}
              {lastUpdatedAt ? ` • Last updated ${lastUpdatedAt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}` : ""}
            </p>
          </div>
        </div>

        {/* Tracking Card */}
        <div className="bg-white/50 backdrop-blur-md rounded-2xl border border-white/20 p-6 mb-6 shadow-sm">
          <h2 className="text-lg font-playfair text-[#2d2d2d] mb-6">Order Tracking</h2>

          {/* Enhanced Status Timeline - 5 Stages */}
          <div className="relative mb-8">
            <div className="flex justify-between items-start">
              {/* Stage 1: Order Confirmed */}
              <div className="flex flex-col items-center flex-1">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${
                  order.status !== "pending" 
                    ? "bg-[#2f8f5a] border-[#2f8f5a]" 
                    : "bg-[#c18c72] border-[#c18c72]"
                }`}>
                  <span className="text-sm font-bold text-white">✓</span>
                </div>
                <p className="mt-2 font-montserrat text-xs text-[#6a625a] text-center font-semibold">Order<br/>Confirmed</p>
              </div>

              {/* Line 1 */}
              <div className="flex-1 mx-2 mt-5">
                <div className={`h-1 ${
                  order.status !== "pending" 
                    ? "bg-[#2f8f5a]" 
                    : "bg-[#2d2d2d]/10"
                }`} />
              </div>

              {/* Stage 2: Payment Verified */}
              <div className="flex flex-col items-center flex-1">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${
                  (order.status === "paid" || order.status === "processing" || order.status === "shipped" || order.status === "out_for_delivery" || order.status === "delivered") 
                    ? "bg-[#2f8f5a] border-[#2f8f5a]" 
                    : "bg-white border-[#2d2d2d]/20"
                }`}>
                  <span className={`text-sm font-bold ${
                    (order.status === "paid" || order.status === "processing" || order.status === "shipped" || order.status === "out_for_delivery" || order.status === "delivered") 
                      ? "text-white" 
                      : "text-[#2d2d2d]"
                  }`}>✓</span>
                </div>
                <p className="mt-2 font-montserrat text-xs text-[#6a625a] text-center font-semibold">Payment<br/>Verified</p>
              </div>

              {/* Line 2 */}
              <div className="flex-1 mx-2 mt-5">
                <div className={`h-1 ${
                  (order.status === "processing" || order.status === "shipped" || order.status === "out_for_delivery" || order.status === "delivered") 
                    ? "bg-[#2f8f5a]" 
                    : "bg-[#2d2d2d]/10"
                }`} />
              </div>

              {/* Stage 3: Preparing to Ship */}
              <div className="flex flex-col items-center flex-1">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${
                  (order.status === "processing" || order.status === "shipped" || order.status === "out_for_delivery" || order.status === "delivered") 
                    ? "bg-[#2f8f5a] border-[#2f8f5a]" 
                    : "bg-white border-[#2d2d2d]/20"
                }`}>
                  <span className={`text-sm font-bold ${
                    (order.status === "processing" || order.status === "shipped" || order.status === "out_for_delivery" || order.status === "delivered") 
                      ? "text-white" 
                      : "text-[#2d2d2d]"
                  }`}>✓</span>
                </div>
                <p className="mt-2 font-montserrat text-xs text-[#6a625a] text-center font-semibold">Preparing<br/>to Ship</p>
              </div>

              {/* Line 3 */}
              <div className="flex-1 mx-2 mt-5">
                <div className={`h-1 ${
                  (order.status === "shipped" || order.status === "out_for_delivery" || order.status === "delivered") 
                    ? "bg-[#2f8f5a]" 
                    : "bg-[#2d2d2d]/10"
                }`} />
              </div>

              {/* Stage 4: Shipped */}
              <div className="flex flex-col items-center flex-1">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${
                  (order.status === "shipped" || order.status === "out_for_delivery" || order.status === "delivered") 
                    ? "bg-[#2f8f5a] border-[#2f8f5a]" 
                    : "bg-white border-[#2d2d2d]/20"
                }`}>
                  <span className={`text-sm font-bold ${
                    (order.status === "shipped" || order.status === "out_for_delivery" || order.status === "delivered") 
                      ? "text-white" 
                      : "text-[#2d2d2d]"
                  }`}>✓</span>
                </div>
                <p className="mt-2 font-montserrat text-xs text-[#6a625a] text-center font-semibold">Shipped</p>
              </div>

              {/* Line 4 */}
              <div className="flex-1 mx-2 mt-5">
                <div className={`h-1 ${
                  order.status === "delivered" 
                    ? "bg-[#2f8f5a]" 
                    : "bg-[#2d2d2d]/10"
                }`} />
              </div>

              {/* Stage 5: Delivered */}
              <div className="flex flex-col items-center flex-1">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${
                  order.status === "delivered" 
                    ? "bg-[#2f8f5a] border-[#2f8f5a]" 
                    : "bg-white border-[#2d2d2d]/20"
                }`}>
                  <span className={`text-sm font-bold ${
                    order.status === "delivered" 
                      ? "text-white" 
                      : "text-[#2d2d2d]"
                  }`}>✓</span>
                </div>
                <p className="mt-2 font-montserrat text-xs text-[#6a625a] text-center font-semibold">Delivered</p>
              </div>
            </div>
          </div>

          {/* Tracking Details */}
          <div className="space-y-4 pt-4 border-t border-white/10">
            <div>
              <p className="text-sm text-[#6a625a] font-montserrat mb-1">Tracking Number</p>
              <p className="font-montserrat text-[#2d2d2d] font-semibold font-mono">
                {order.tracking_number || order.order_code}
              </p>
              <p className="text-xs text-[#6a625a] font-montserrat mt-1">
                Track on carrier website using this number
              </p>
            </div>

            <div>
              <p className="text-sm text-[#6a625a] font-montserrat mb-1">Carrier</p>
              <p className="font-montserrat text-[#2d2d2d]">Express Delivery Service</p>
            </div>

            <div>
              <p className="text-sm text-[#6a625a] font-montserrat mb-1">Expected Delivery</p>
              <p className="font-montserrat text-[#2d2d2d]">
                {(() => {
                  const created = new Date(order.created_at);
                  const delivery = new Date(created.getTime() + 5 * 24 * 60 * 60 * 1000);
                  return delivery.toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  });
                })()}
              </p>
            </div>

            <div className="bg-[#f9f7f2] rounded-lg p-3 mt-4">
              <p className="text-xs text-[#6a625a] font-montserrat">
                {order.status === "delivered" 
                  ? "✓ Your order has been delivered. Please check with your neighbors if you're not home."
                  : order.status === "out_for_delivery"
                  ? "🚚 Your package is out for delivery and should arrive today."
                  : order.status === "shipped"
                  ? "📦 Your order is on its way! You should receive it within 2-5 business days."
                  : (order.status === "processing" || order.status === "paid")
                  ? "🎉 Payment confirmed. Your order is being prepared for shipment."
                  : "⏳ Your order is awaiting payment confirmation."}
              </p>
            </div>
          </div>
        </div>

        {/* Order Summary Card */}
        <div className="bg-white/50 backdrop-blur-md rounded-2xl border border-white/20 p-6 mb-6 shadow-sm">
          <h2 className="text-lg font-playfair text-[#2d2d2d] mb-4">Order Summary</h2>

          {/* Items */}
          <div className="space-y-4 mb-6">
            <h3 className="font-montserrat font-semibold text-[#2d2d2d]">Items</h3>
            {order.items && order.items.length > 0 ? (
              <ul className="space-y-3">
                {order.items.map((item, idx) => (
                  <li key={idx} className="flex justify-between items-start pb-3 border-b border-white/10">
                    <div className="flex-1">
                      <p className="font-montserrat font-medium text-[#2d2d2d]">{item.name}</p>
                      <p className="text-sm text-[#6a625a] font-montserrat">
                        Qty: {item.quantity}
                        {item.size && ` | Size: ${item.size}`}
                        {item.color && ` | Color: ${item.color}`}
                      </p>
                    </div>
                    <p className="font-montserrat font-semibold text-[#2d2d2d] whitespace-nowrap ml-4">
                      {formatCurrency(item.price * item.quantity)}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[#6a625a] font-montserrat text-sm">No items in this order</p>
            )}
          </div>

          {/* Pricing Breakdown */}
          <div className="space-y-2 pt-4 border-t border-white/10">
            <div className="flex justify-between font-montserrat text-[#6a625a]">
              <span>Subtotal</span>
              <span>{formatCurrency(order.subtotal)}</span>
            </div>
            <div className="flex justify-between font-montserrat text-[#6a625a]">
              <span>Delivery</span>
              <span>{formatCurrency(order.delivery)}</span>
            </div>
            <div className="flex justify-between font-montserrat text-[#6a625a]">
              <span>Tax</span>
              <span>{formatCurrency(order.tax)}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-white/10">
              <span className="font-playfair text-lg text-[#2d2d2d]">Total</span>
              <span className="font-playfair text-lg text-[#c18c72] font-semibold">{formatCurrency(order.total)}</span>
            </div>
          </div>
        </div>

        {/* Delivery Information Card */}
        <div className="bg-white/50 backdrop-blur-md rounded-2xl border border-white/20 p-6 mb-6 shadow-sm">
          <h2 className="text-lg font-playfair text-[#2d2d2d] mb-4">Delivery Information</h2>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-[#6a625a] font-montserrat mb-1">Delivery Address</p>
              <p className="font-montserrat text-[#2d2d2d]">{order.delivery_address}</p>
            </div>
            <div>
              <p className="text-sm text-[#6a625a] font-montserrat mb-1">Estimated Delivery</p>
              <p className="font-montserrat text-[#2d2d2d]">2-5 business days</p>
            </div>
          </div>
        </div>

        {/* Customer Information Card */}
        <div className="bg-white/50 backdrop-blur-md rounded-2xl border border-white/20 p-6 mb-8 shadow-sm">
          <h2 className="text-lg font-playfair text-[#2d2d2d] mb-4">Customer Information</h2>
          <div className="space-y-3">
            <div>
              <p className="text-sm text-[#6a625a] font-montserrat mb-1">Name</p>
              <p className="font-montserrat text-[#2d2d2d]">{order.customer_name}</p>
            </div>
            <div>
              <p className="text-sm text-[#6a625a] font-montserrat mb-1">Email</p>
              <p className="font-montserrat text-[#2d2d2d]">{order.customer_email}</p>
            </div>
            <div>
              <p className="text-sm text-[#6a625a] font-montserrat mb-1">Order Date</p>
              <p className="font-montserrat text-[#2d2d2d]">{new Date(order.created_at).toLocaleDateString()}</p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4">
          <Link
            href="/shop"
            className="flex-1 px-6 py-3 bg-[#2d2d2d] text-white rounded-lg font-montserrat font-medium hover:bg-[#1a1a1a] transition-colors text-center"
          >
            Continue Shopping
          </Link>
          <button
            onClick={() => window.print()}
            className="flex-1 px-6 py-3 border-2 border-[#c18c72] text-[#c18c72] rounded-lg font-montserrat font-medium hover:bg-[#c18c72]/5 transition-colors"
          >
            Print Order
          </button>
        </div>
      </div>
    </div>
  );
}
