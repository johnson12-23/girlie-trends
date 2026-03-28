"use client";

import { useEffect, useState } from "react";
import { useAdminAuth } from "../components/admin-auth";
import { adminRequest } from "../components/admin-api";

type Customer = {
  name: string;
  email: string;
  ordersCount: number;
  totalSpent: number;
  lastOrder: string;
  orderCodes: string[];
};

const formatCurrency = (value: number) => `GHS ${Number(value || 0).toFixed(2)}`;

export default function AdminCustomersPage() {
  const { adminKey } = useAdminAuth();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadCustomers = async () => {
      if (!adminKey) return;
      setLoading(true);
      setError("");
      try {
        const payload = await adminRequest<{ customers: Customer[] }>("/api/admin/customers", adminKey);
        setCustomers(payload.customers);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load customers");
      } finally {
        setLoading(false);
      }
    };

    void loadCustomers();
  }, [adminKey]);

  useEffect(() => {
    if (!adminKey) {
      return;
    }

    const interval = window.setInterval(async () => {
      try {
        const payload = await adminRequest<{ customers: Customer[] }>("/api/admin/customers", adminKey);
        setCustomers(payload.customers);
      } catch {
        // Keep existing customer list on polling errors.
      }
    }, 20000);

    return () => window.clearInterval(interval);
  }, [adminKey]);

  return (
    <div>
      <p className="font-poppins text-[0.64rem] uppercase tracking-[0.18em] text-[#c18c72]">People</p>
      <h1 className="mt-1 font-playfair text-3xl text-[#2d2d2d]">Customers</h1>

      {loading ? <p className="mt-4 font-poppins text-sm text-[#6a625a]">Loading customers...</p> : null}
      {error ? <p className="mt-4 font-poppins text-sm text-[#b03a3a]">{error}</p> : null}

      {!loading && !error ? (
        <div className="mt-4 rounded-2xl border border-[#2d2d2d]/10 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-[#f8f5f0] text-[#6a625a] font-poppins text-[0.64rem] uppercase tracking-[0.12em]">
              <tr>
                <th className="px-3 py-2 text-left">Name</th>
                <th className="px-3 py-2 text-left">Email</th>
                <th className="px-3 py-2 text-left">Orders Count</th>
                <th className="px-3 py-2 text-left">Total Spent</th>
                <th className="px-3 py-2 text-left">Last Order</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((customer) => (
                <tr key={customer.email} className="border-t border-[#2d2d2d]/10 font-poppins text-xs text-[#2d2d2d]">
                  <td className="px-3 py-2">{customer.name}</td>
                  <td className="px-3 py-2">{customer.email}</td>
                  <td className="px-3 py-2">{customer.ordersCount}</td>
                  <td className="px-3 py-2">{formatCurrency(customer.totalSpent)}</td>
                  <td className="px-3 py-2">{new Date(customer.lastOrder).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
