"use client";

import { useEffect, useState } from "react";
import { useAdminAuth } from "./components/admin-auth";
import { adminRequest } from "./components/admin-api";

type DashboardPayload = {
  stats: {
    totalOrders: number;
    pendingOrders: number;
    shippedOrders: number;
    deliveredOrders: number;
    totalCustomers: number;
    newMessages: number;
  };
  recentOrders: Array<{
    order_code: string;
    customer_name: string;
    customer_email: string;
    total: number;
    status: string;
    created_at: string;
  }>;
  recentMessages: Array<{
    id: string;
    name: string;
    email: string;
    message: string;
    is_read: boolean;
    created_at: string;
  }>;
};

const statCards: Array<{ key: keyof DashboardPayload["stats"]; label: string }> = [
  { key: "totalOrders", label: "Total Orders" },
  { key: "pendingOrders", label: "Pending Orders" },
  { key: "shippedOrders", label: "Shipped Orders" },
  { key: "deliveredOrders", label: "Delivered Orders" },
  { key: "totalCustomers", label: "Total Customers" },
  { key: "newMessages", label: "New Messages" },
];

const formatCurrency = (value: number) => `GHS ${Number(value || 0).toFixed(2)}`;

export default function AdminDashboardPage() {
  const { adminKey } = useAdminAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState<DashboardPayload | null>(null);

  useEffect(() => {
    const loadData = async () => {
      if (!adminKey) {
        return;
      }

      setLoading(true);
      setError("");

      try {
        const payload = await adminRequest<DashboardPayload>("/api/admin/dashboard", adminKey);
        setData(payload);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load dashboard");
      } finally {
        setLoading(false);
      }
    };

    void loadData();
  }, [adminKey]);

  useEffect(() => {
    if (!adminKey) {
      return;
    }

    const interval = window.setInterval(async () => {
      try {
        const payload = await adminRequest<DashboardPayload>("/api/admin/dashboard", adminKey);
        setData(payload);
      } catch {
        // Keep prior dashboard state on polling errors.
      }
    }, 15000);

    return () => window.clearInterval(interval);
  }, [adminKey]);

  if (loading) {
    return <p className="font-poppins text-sm text-[#6a625a]">Loading dashboard...</p>;
  }

  if (error) {
    return <p className="font-poppins text-sm text-[#b03a3a]">{error}</p>;
  }

  if (!data) {
    return <p className="font-poppins text-sm text-[#6a625a]">No dashboard data available.</p>;
  }

  return (
    <div>
      <p className="font-poppins text-[0.64rem] uppercase tracking-[0.18em] text-[#c18c72]">Overview</p>
      <h1 className="mt-1 font-playfair text-3xl text-[#2d2d2d]">Dashboard</h1>

      <div className="mt-5 grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {statCards.map((card) => (
          <div key={card.key} className="rounded-2xl border border-[#2d2d2d]/10 bg-[#fdfbf8] px-4 py-4">
            <p className="font-poppins text-[0.64rem] uppercase tracking-[0.14em] text-[#6a625a]">{card.label}</p>
            <p className="mt-2 font-playfair text-3xl text-[#2d2d2d]">{data.stats[card.key]}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid xl:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[#2d2d2d]/10 overflow-hidden">
          <div className="px-4 py-3 border-b border-[#2d2d2d]/10 bg-[#fdfbf8]">
            <h2 className="font-playfair text-xl text-[#2d2d2d]">Recent Orders</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-[#f8f5f0] text-[#6a625a] font-poppins text-[0.64rem] uppercase tracking-[0.12em]">
                <tr>
                  <th className="px-3 py-2 text-left">Order</th>
                  <th className="px-3 py-2 text-left">Customer</th>
                  <th className="px-3 py-2 text-left">Amount</th>
                  <th className="px-3 py-2 text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.recentOrders.map((order) => (
                  <tr key={order.order_code} className="border-t border-[#2d2d2d]/10 font-poppins text-xs text-[#2d2d2d]">
                    <td className="px-3 py-2">{order.order_code}</td>
                    <td className="px-3 py-2">{order.customer_name}</td>
                    <td className="px-3 py-2">{formatCurrency(order.total)}</td>
                    <td className="px-3 py-2 uppercase text-[0.62rem]">{order.status.replace(/_/g, " ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-[#2d2d2d]/10 overflow-hidden">
          <div className="px-4 py-3 border-b border-[#2d2d2d]/10 bg-[#fdfbf8]">
            <h2 className="font-playfair text-xl text-[#2d2d2d]">Recent Messages</h2>
          </div>
          <div className="divide-y divide-[#2d2d2d]/10">
            {data.recentMessages.map((message) => (
              <div key={message.id} className="px-4 py-3">
                <p className="font-poppins text-xs text-[#2d2d2d] font-semibold">{message.name} ({message.email})</p>
                <p className="mt-1 font-poppins text-xs text-[#6a625a] line-clamp-2">{message.message}</p>
              </div>
            ))}
            {!data.recentMessages.length ? <p className="px-4 py-4 font-poppins text-xs text-[#6a625a]">No messages yet.</p> : null}
          </div>
        </div>
      </div>
    </div>
  );
}
