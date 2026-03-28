"use client";

import { useState } from "react";
import { useAdminAuth } from "../components/admin-auth";

export default function AdminSettingsPage() {
  const { adminKey, setAdminKey, clearAdminKey } = useAdminAuth();
  const [draftKey, setDraftKey] = useState(adminKey);

  return (
    <div>
      <p className="font-poppins text-[0.64rem] uppercase tracking-[0.18em] text-[#c18c72]">Configuration</p>
      <h1 className="mt-1 font-playfair text-3xl text-[#2d2d2d]">Settings</h1>

      <div className="mt-5 max-w-xl rounded-2xl border border-[#2d2d2d]/10 p-4 bg-[#fdfbf8]">
        <label className="block font-poppins text-[0.64rem] uppercase tracking-[0.14em] text-[#6a625a] mb-2">
          Admin API Key
        </label>
        <input
          type="password"
          value={draftKey}
          onChange={(event) => setDraftKey(event.target.value)}
          className="w-full rounded-xl border border-[#2d2d2d]/14 px-3 py-2 font-poppins text-xs"
        />

        <div className="mt-3 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => setAdminKey(draftKey.trim())}
            className="rounded-xl bg-[#2d2d2d] px-4 py-2 font-poppins text-[0.64rem] uppercase tracking-[0.14em] text-white"
          >
            Save Key
          </button>
          <button
            type="button"
            onClick={() => {
              setDraftKey("");
              clearAdminKey();
            }}
            className="rounded-xl border border-[#2d2d2d]/16 px-4 py-2 font-poppins text-[0.64rem] uppercase tracking-[0.14em] text-[#2d2d2d]"
          >
            Clear Key
          </button>
        </div>
      </div>

      <div className="mt-5 rounded-2xl border border-[#2d2d2d]/10 p-4">
        <h2 className="font-playfair text-2xl text-[#2d2d2d]">Quick Links</h2>
        <ul className="mt-3 space-y-2 font-poppins text-sm text-[#6a625a]">
          <li>Orders Health Check: /api/admin/orders/health</li>
          <li>Public Order Tracking: /orders</li>
          <li>Admin Dashboard Home: /admin</li>
        </ul>
      </div>
    </div>
  );
}
