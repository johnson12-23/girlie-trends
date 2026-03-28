"use client";

import { useCallback, useEffect, useState } from "react";
import { useAdminAuth } from "../components/admin-auth";
import { adminRequest } from "../components/admin-api";

type OrderRow = {
  order_code: string;
  customer_name: string;
  status: string;
  tracking_number?: string;
  tracking_note?: string;
};

type HealthPayload = {
  healthy?: boolean;
  missingRequiredColumns?: string[];
  missingOptionalColumns?: string[];
};

const statusOptions = ["pending", "paid", "processing", "shipped", "out_for_delivery", "delivered"];
const stageActions: Array<{ key: "processing" | "shipped" | "delivered"; label: string }> = [
  { key: "processing", label: "Preparing to Ship" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
];

const statusLabel = (value: string) => {
  switch (value) {
    case "processing":
      return "Preparing to Ship";
    case "out_for_delivery":
      return "Out for Delivery";
    default:
      return value.replace(/_/g, " ");
  }
};

export default function AdminTrackingPage() {
  const { adminKey } = useAdminAuth();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingCode, setSavingCode] = useState("");
  const [toast, setToast] = useState("");
  const [schemaWarning, setSchemaWarning] = useState("");

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const payload = await adminRequest<{ orders: OrderRow[] }>("/api/admin/orders?status=all", adminKey);
      setOrders(payload.orders);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load tracking list");
    } finally {
      setLoading(false);
    }
  }, [adminKey]);

  useEffect(() => {
    if (!adminKey) return;
    void loadOrders();
  }, [adminKey, loadOrders]);

  useEffect(() => {
    const checkSchema = async () => {
      if (!adminKey) {
        return;
      }

      try {
        const payload = await adminRequest<HealthPayload>("/api/admin/orders/health", adminKey);
        const missing = [
          ...(payload.missingRequiredColumns ?? []),
          ...(payload.missingOptionalColumns ?? []),
        ];

        const missingTracking = missing.filter(
          (column) => column === "tracking_number" || column === "tracking_note",
        );

        if (missingTracking.length) {
          setSchemaWarning(
            `Database schema warning: missing ${missingTracking.join(", ")}. Run supabase/orders.sql and refresh schema cache.`,
          );
          return;
        }

        setSchemaWarning("");
      } catch {
        // Keep existing warning state unchanged on transient health-check failures.
      }
    };

    void checkSchema();
  }, [adminKey]);

  useEffect(() => {
    if (!adminKey) {
      return;
    }

    const interval = window.setInterval(() => {
      void loadOrders();
    }, 15000);

    return () => window.clearInterval(interval);
  }, [adminKey, loadOrders]);

  useEffect(() => {
    if (!toast) {
      return;
    }

    const timeout = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const updateTracking = async (order: OrderRow, updates: Partial<OrderRow>) => {
    setSavingCode(order.order_code);
    setError("");
    try {
      const result = await adminRequest<{ message: string; emailNotification?: string }>("/api/admin/tracking", adminKey, {
        method: "PATCH",
        body: JSON.stringify({
          orderCode: order.order_code,
          status: updates.status ?? order.status,
          trackingNumber: updates.tracking_number ?? order.tracking_number ?? "",
          trackingNote: updates.tracking_note ?? order.tracking_note ?? "",
        }),
      });

      setOrders((current) =>
        current.map((row) => (row.order_code === order.order_code ? { ...row, ...updates } : row)),
      );
      setToast(result.emailNotification ? `Updated. ${result.emailNotification}` : "Tracking updated successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update tracking");
    } finally {
      setSavingCode("");
    }
  };

  const copyTrackingLink = async (orderCode: string) => {
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
    const link = `${baseUrl}/orders/${encodeURIComponent(orderCode)}`;

    try {
      await navigator.clipboard.writeText(link);
      setToast("Tracking link copied.");
    } catch {
      setToast("Unable to copy link automatically.");
    }
  };

  return (
    <div>
      <p className="font-poppins text-[0.64rem] uppercase tracking-[0.18em] text-[#c18c72]">Shipping</p>
      <h1 className="mt-1 font-playfair text-3xl text-[#2d2d2d]">Tracking</h1>
      <p className="mt-2 font-poppins text-xs text-[#6a625a]">
        Move client orders through modern stages: <span className="font-semibold">Preparing to Ship</span> → <span className="font-semibold">Shipped</span> → <span className="font-semibold">Delivered</span>.
      </p>

      {toast ? <p className="mt-3 font-poppins text-xs text-[#2f8f5a]">{toast}</p> : null}
      {schemaWarning ? <p className="mt-2 font-poppins text-xs text-[#b03a3a]">{schemaWarning}</p> : null}

      {loading ? <p className="mt-4 font-poppins text-sm text-[#6a625a]">Loading tracking table...</p> : null}
      {error ? <p className="mt-4 font-poppins text-sm text-[#b03a3a]">{error}</p> : null}

      {!loading && !error ? (
        <div className="mt-4 rounded-2xl border border-[#2d2d2d]/10 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-[#f8f5f0] text-[#6a625a] font-poppins text-[0.64rem] uppercase tracking-[0.12em]">
              <tr>
                <th className="px-3 py-2 text-left">Order ID</th>
                <th className="px-3 py-2 text-left">Customer</th>
                <th className="px-3 py-2 text-left">Status</th>
                <th className="px-3 py-2 text-left">Tracking Code</th>
                <th className="px-3 py-2 text-left">Tracking Note</th>
                <th className="px-3 py-2 text-left">Quick Stage</th>
                <th className="px-3 py-2 text-left">Update</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.order_code} className="border-t border-[#2d2d2d]/10 font-poppins text-xs text-[#2d2d2d] align-top">
                  <td className="px-3 py-2 whitespace-nowrap">{order.order_code}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{order.customer_name}</td>
                  <td className="px-3 py-2 min-w-[160px]">
                    <select
                      value={order.status}
                      onChange={(event) => void updateTracking(order, { status: event.target.value })}
                      className="w-full rounded-lg border border-[#2d2d2d]/14 px-2 py-1.5 text-xs"
                    >
                      {statusOptions.map((status) => (
                        <option key={status} value={status}>{statusLabel(status)}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2 min-w-[170px]">
                    <input
                      value={order.tracking_number || ""}
                      onChange={(event) => {
                        const value = event.target.value;
                        setOrders((current) => current.map((row) => row.order_code === order.order_code ? { ...row, tracking_number: value } : row));
                      }}
                      className="w-full rounded-lg border border-[#2d2d2d]/14 px-2 py-1.5 text-xs"
                    />
                  </td>
                  <td className="px-3 py-2 min-w-[240px]">
                    <input
                      value={order.tracking_note || ""}
                      onChange={(event) => {
                        const value = event.target.value;
                        setOrders((current) => current.map((row) => row.order_code === order.order_code ? { ...row, tracking_note: value } : row));
                      }}
                      className="w-full rounded-lg border border-[#2d2d2d]/14 px-2 py-1.5 text-xs"
                    />
                  </td>
                  <td className="px-3 py-2 min-w-[230px]">
                    <div className="flex flex-wrap gap-1.5">
                      {stageActions.map((stage) => {
                        const active = order.status === stage.key || (stage.key === "shipped" && order.status === "out_for_delivery");
                        return (
                          <button
                            key={`${order.order_code}-${stage.key}`}
                            type="button"
                            disabled={savingCode === order.order_code}
                            onClick={() => void updateTracking(order, { status: stage.key })}
                            className={`rounded-full px-2.5 py-1 text-[0.58rem] uppercase tracking-[0.12em] border transition-colors ${
                              active
                                ? "bg-[#2d2d2d] text-white border-[#2d2d2d]"
                                : "text-[#2d2d2d] border-[#2d2d2d]/18 hover:border-[#c18c72] hover:text-[#c18c72]"
                            } disabled:opacity-60`}
                          >
                            {stage.label}
                          </button>
                        );
                      })}
                    </div>
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    <div className="flex flex-col gap-1.5">
                      <button
                        type="button"
                        disabled={savingCode === order.order_code}
                        onClick={() => void updateTracking(order, {
                          tracking_number: order.tracking_number || "",
                          tracking_note: order.tracking_note || "",
                        })}
                        className="rounded-lg bg-[#2d2d2d] px-2.5 py-1.5 text-[0.62rem] uppercase tracking-[0.12em] text-white disabled:opacity-60"
                      >
                        {savingCode === order.order_code ? "Saving..." : "Update"}
                      </button>
                      <button
                        type="button"
                        onClick={() => void copyTrackingLink(order.order_code)}
                        className="rounded-lg border border-[#2d2d2d]/15 px-2.5 py-1.5 text-[0.62rem] uppercase tracking-[0.12em] text-[#2d2d2d] hover:border-[#c18c72] hover:text-[#c18c72]"
                      >
                        Copy Tracking Link
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
