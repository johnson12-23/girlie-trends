"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { AdminAuthProvider, useAdminAuth } from "./components/admin-auth";

const navItems = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/customers", label: "Customers" },
  { href: "/admin/messages", label: "Messages" },
  { href: "/admin/tracking", label: "Tracking" },
  { href: "/admin/settings", label: "Settings" },
];

function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [draftKey, setDraftKey] = useState("");
  const { adminKey, isReady, setAdminKey, clearAdminKey } = useAdminAuth();

  if (!isReady) {
    return <div className="min-h-screen bg-[#f8f6f2]" />;
  }

  if (!adminKey) {
    return (
      <div className="min-h-screen bg-[#f8f6f2] p-6 md:p-10">
        <div className="max-w-lg mx-auto mt-16 rounded-3xl border border-[#2d2d2d]/10 bg-white p-6 shadow-[0_16px_40px_rgba(45,45,45,0.08)]">
          <p className="font-poppins text-[0.66rem] uppercase tracking-[0.18em] text-[#c18c72]">Girlie Trends Admin</p>
          <h1 className="mt-2 font-playfair text-3xl text-[#2d2d2d]">Sign In</h1>
          <p className="mt-2 font-poppins text-sm text-[#6a625a]">Enter your admin key to access the dashboard.</p>

          <input
            type="password"
            value={draftKey}
            onChange={(event) => setDraftKey(event.target.value)}
            placeholder="ADMIN_UPDATE_KEY"
            className="mt-5 w-full rounded-xl border border-[#2d2d2d]/14 px-4 py-3 font-poppins text-sm focus:outline-none focus:border-[#c18c72]"
          />

          <button
            type="button"
            onClick={() => setAdminKey(draftKey.trim())}
            disabled={!draftKey.trim()}
            className="mt-4 w-full rounded-xl bg-[#2d2d2d] py-3 font-poppins text-xs uppercase tracking-[0.14em] text-white disabled:opacity-60 disabled:cursor-not-allowed"
          >
            Enter Admin Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f6f2]">
      <div className="mx-auto max-w-[1400px] p-4 md:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-4">
          <aside className="rounded-3xl border border-[#2d2d2d]/10 bg-white p-4 md:p-5 h-fit lg:sticky lg:top-4">
            <div className="mb-5">
              <p className="font-poppins text-[0.62rem] uppercase tracking-[0.2em] text-[#c18c72]">Admin Panel</p>
              <h2 className="mt-1 font-playfair text-2xl text-[#2d2d2d]">Girlie Trends</h2>
            </div>

            <nav className="space-y-2">
              {navItems.map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`block rounded-xl px-3.5 py-2.5 font-poppins text-[0.68rem] uppercase tracking-[0.12em] transition-colors ${
                      active
                        ? "bg-[#c18c72]/12 text-[#a67558] border border-[#c18c72]/30"
                        : "text-[#2d2d2d] border border-transparent hover:border-[#2d2d2d]/12 hover:bg-[#2d2d2d]/[0.03]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={clearAdminKey}
              className="mt-5 w-full rounded-xl border border-[#2d2d2d]/15 py-2.5 font-poppins text-[0.66rem] uppercase tracking-[0.14em] text-[#2d2d2d] hover:border-[#c18c72] hover:text-[#c18c72]"
            >
              Logout
            </button>
          </aside>

          <section className="rounded-3xl border border-[#2d2d2d]/10 bg-white p-4 md:p-6 min-h-[76vh]">{children}</section>
        </div>
      </div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminAuthProvider>
      <Shell>{children}</Shell>
    </AdminAuthProvider>
  );
}
