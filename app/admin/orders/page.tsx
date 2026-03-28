"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAdminAuth } from "../components/admin-auth";
import { adminRequest } from "../components/admin-api";

type Order = {
  order_code: string;
  customer_name: string;
  customer_email: string;
  customer_phone?: string;
  delivery_address: string;
  items: Array<{ name: string; quantity: number; price: number; size?: string; color?: string }>;
  total: number;
  status: string;
  tracking_number?: string;
  tracking_note?: string;
  created_at: string;
};

const formatCurrency = (value: number) => `GHS ${Number(value || 0).toFixed(2)}`;

export default function AdminOrdersPage() {
  const { adminKey } = useAdminAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Order | null>(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({ status: statusFilter, search });
      const payload = await adminRequest<{ orders: Order[] }>(`/api/admin/orders?${params.toString()}`, adminKey);
      setOrders(payload.orders);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load orders");
    } finally {
      setLoading(false);
    }
  }, [adminKey, search, statusFilter]);

  useEffect(() => {
    if (!adminKey) return;
    void fetchOrders();
  }, [adminKey, fetchOrders]);

  useEffect(() => {
    if (!adminKey) {
      return;
    }

    const interval = window.setInterval(() => {
      void fetchOrders();
    }, 15000);

    return () => window.clearInterval(interval);
  }, [adminKey, fetchOrders]);

  useEffect(() => {
    if (!toast) {
      return;
    }

    const timeout = window.setTimeout(() => setToast(""), 2800);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const statusOptions = useMemo(() => ["all", "pending", "paid", "processing", "shipped", "out_for_delivery", "delivered"], []);

  const exportCsv = () => {
    if (!orders.length) {
      setToast("No orders available to export.");
      return;
    }

    const header = ["order_code", "customer_name", "customer_email", "total", "status", "created_at"];
    const rows = orders.map((order) => [
      order.order_code,
      order.customer_name,
      order.customer_email,
      String(order.total),
      order.status,
      order.created_at,
    ]);

    const csv = [header, ...rows]
      .map((row) => row.map((field) => `"${String(field).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setToast("Orders exported to CSV.");
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-poppins text-[0.64rem] uppercase tracking-[0.18em] text-[#c18c72]">Management</p>
          <h1 className="mt-1 font-playfair text-3xl text-[#2d2d2d]">Orders</h1>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="rounded-xl border border-[#2d2d2d]/15 px-3.5 py-2 font-poppins text-[0.64rem] uppercase tracking-[0.14em] text-[#2d2d2d] hover:border-[#c18c72] hover:text-[#c18c72]"
        >
          Export CSV
        </button>
      </div>

      {toast ? <p className="mt-3 font-poppins text-xs text-[#2f8f5a]">{toast}</p> : null}

      <div className="mt-4 grid md:grid-cols-[200px_1fr_auto] gap-2.5">
        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          className="rounded-xl border border-[#2d2d2d]/14 px-3 py-2 font-poppins text-xs"
        >
          {statusOptions.map((status) => (
            <option key={status} value={status}>{status === "all" ? "All statuses" : status.replace(/_/g, " ")}</option>
          ))}
        </select>

        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by order code, customer, email"
          className="rounded-xl border border-[#2d2d2d]/14 px-3 py-2 font-poppins text-xs"
        />

        <button
          type="button"
          onClick={() => void fetchOrders()}
          className="rounded-xl bg-[#2d2d2d] px-4 py-2 font-poppins text-[0.64rem] uppercase tracking-[0.14em] text-white"
        >
          Search
        </button>
      </div>

      {loading ? <p className="mt-4 font-poppins text-sm text-[#6a625a]">Loading orders...</p> : null}
      {error ? <p className="mt-4 font-poppins text-sm text-[#b03a3a]">{error}</p> : null}

      {!loading && !error ? (
        <div className="mt-4 rounded-2xl border border-[#2d2d2d]/10 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-[#f8f5f0] text-[#6a625a] font-poppins text-[0.64rem] uppercase tracking-[0.12em]">
              <tr>
                <th className="px-3 py-2 text-left">Order ID</th>
                <th className="px-3 py-2 text-left">Customer</th>
                <th className="px-3 py-2 text-left">Email</th>
                <th className="px-3 py-2 text-left">Amount</th>
                <th className="px-3 py-2 text-left">Status</th>
                <th className="px-3 py-2 text-left">Action</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.order_code} className="border-t border-[#2d2d2d]/10 font-poppins text-xs text-[#2d2d2d]">
                  <td className="px-3 py-2">{order.order_code}</td>
                  <td className="px-3 py-2">{order.customer_name}</td>
                  <td className="px-3 py-2">{order.customer_email}</td>
                  <td className="px-3 py-2">{formatCurrency(order.total)}</td>
                  <td className="px-3 py-2 uppercase text-[0.62rem]">{order.status.replace(/_/g, " ")}</td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      onClick={() => setSelected(order)}
                      className="rounded-lg border border-[#2d2d2d]/15 px-2.5 py-1 text-[0.62rem] uppercase tracking-[0.12em] hover:border-[#c18c72] hover:text-[#c18c72]"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {selected ? (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
          <button type="button" className="absolute inset-0 bg-black/40" onClick={() => setSelected(null)} />
          <div className="relative w-full max-w-2xl rounded-2xl bg-white p-5 border border-[#2d2d2d]/10 shadow-xl overflow-y-auto max-h-[85vh]">
            <h2 className="font-playfair text-2xl text-[#2d2d2d]">Order Details</h2>
            <p className="mt-1 font-poppins text-xs text-[#6a625a]">{selected.order_code}</p>

            <div className="mt-4 grid sm:grid-cols-2 gap-3 font-poppins text-xs text-[#2d2d2d]">
              <p><span className="text-[#6a625a]">Customer:</span> {selected.customer_name}</p>
              <p><span className="text-[#6a625a]">Email:</span> {selected.customer_email}</p>
              <p><span className="text-[#6a625a]">Phone:</span> {selected.customer_phone || "-"}</p>
              <p><span className="text-[#6a625a]">Status:</span> {selected.status.replace(/_/g, " ")}</p>
              <p className="sm:col-span-2"><span className="text-[#6a625a]">Address:</span> {selected.delivery_address}</p>
            </div>

            <div className="mt-4 rounded-xl border border-[#2d2d2d]/10">
              <div className="px-3 py-2 border-b border-[#2d2d2d]/10 bg-[#f8f5f0] font-poppins text-[0.64rem] uppercase tracking-[0.12em] text-[#6a625a]">Items</div>
              <div className="divide-y divide-[#2d2d2d]/10">
                {selected.items?.map((item, idx) => (
                  <div key={`${selected.order_code}-${idx}`} className="px-3 py-2.5 flex items-center justify-between gap-2 font-poppins text-xs">
                    <span>{item.name} | Qty {item.quantity}</span>
                    <span>{formatCurrency(item.price * item.quantity)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-xl bg-[#2d2d2d] px-4 py-2 font-poppins text-[0.66rem] uppercase tracking-[0.14em] text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
