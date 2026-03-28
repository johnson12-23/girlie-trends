"use client";

import { useMemo, useState } from "react";

type HealthResponse = {
  healthy?: boolean;
  tableExists?: boolean;
  message?: string;
  missingRequiredColumns?: string[];
  missingOptionalColumns?: string[];
  presentColumns?: string[];
  suggestions?: string[];
  error?: string;
};

export default function AdminToolsPage() {
  const [adminKey, setAdminKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<HealthResponse | null>(null);
  const [requestError, setRequestError] = useState("");

  const statusLabel = useMemo(() => {
    if (!response) return "Not checked";
    if (response.healthy) return "Healthy";
    return "Needs Fix";
  }, [response]);

  const statusClass = useMemo(() => {
    if (!response) return "border-[#2d2d2d]/20 bg-white text-[#2d2d2d]";
    if (response.healthy) return "border-[#2f8f5a]/30 bg-[#eaf8f0] text-[#2f8f5a]";
    return "border-[#c64949]/30 bg-[#fff1f1] text-[#b03a3a]";
  }, [response]);

  const runHealthCheck = async () => {
    if (!adminKey.trim()) {
      setRequestError("Enter your admin key to run schema health check.");
      return;
    }

    setLoading(true);
    setRequestError("");

    try {
      const checkResponse = await fetch("/api/admin/orders/health", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${adminKey.trim()}`,
        },
      });

      const payload = (await checkResponse.json()) as HealthResponse & { message?: string };

      if (!checkResponse.ok) {
        setResponse(null);
        setRequestError(payload.message ?? "Health check failed.");
        return;
      }

      setResponse(payload);
    } catch (error) {
      setResponse(null);
      setRequestError(error instanceof Error ? error.message : "Unable to reach health endpoint.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f9f7f2] to-white pt-24 px-4 sm:px-6 lg:px-8 pb-10">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="bg-white/60 backdrop-blur-md rounded-2xl border border-white/20 p-6 shadow-sm">
          <p className="font-poppins uppercase tracking-[0.2em] text-[0.62rem] text-[#c18c72] mb-2">Admin</p>
          <h1 className="text-3xl md:text-4xl font-playfair text-[#2d2d2d]">Schema Health Check</h1>
          <p className="font-montserrat text-sm text-[#6a625a] mt-2">
            Verify that the orders table has required checkout columns before payments run.
          </p>
        </div>

        <div className="bg-white/60 backdrop-blur-md rounded-2xl border border-white/20 p-6 shadow-sm space-y-4">
          <div>
            <label htmlFor="admin-key" className="block text-sm font-montserrat font-semibold text-[#2d2d2d] mb-2">
              Admin Key
            </label>
            <input
              id="admin-key"
              type="password"
              value={adminKey}
              onChange={(event) => setAdminKey(event.target.value)}
              placeholder="Enter ADMIN_UPDATE_KEY"
              className="w-full px-4 py-3 rounded-lg border-2 border-[#2d2d2d]/12 bg-white text-[#2d2d2d] font-montserrat placeholder:text-[#6a625a]/50 focus:outline-none focus:border-[#c18c72] transition-colors"
            />
          </div>

          <button
            type="button"
            onClick={runHealthCheck}
            disabled={loading}
            className="inline-flex items-center rounded-full bg-[#2d2d2d] text-white px-5 py-3 font-poppins text-[0.7rem] uppercase tracking-[0.14em] hover:bg-[#1a1a1a] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? "Checking..." : "Run Orders Health Check"}
          </button>

          {requestError ? <p className="text-sm font-montserrat text-[#b03a3a]">{requestError}</p> : null}
        </div>

        <div className="bg-white/60 backdrop-blur-md rounded-2xl border border-white/20 p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h2 className="text-xl font-playfair text-[#2d2d2d]">Current Status</h2>
            <span className={`inline-flex items-center rounded-full border px-3 py-1 font-poppins text-[0.62rem] uppercase tracking-[0.14em] ${statusClass}`}>
              {statusLabel}
            </span>
          </div>

          {!response ? (
            <p className="mt-3 text-sm font-montserrat text-[#6a625a]">Run the check to see schema details.</p>
          ) : (
            <div className="mt-4 space-y-4">
              <p className="text-sm font-montserrat text-[#2d2d2d]">{response.message ?? "No message returned."}</p>

              <div>
                <p className="font-montserrat text-sm font-semibold text-[#2d2d2d] mb-2">Missing Required Columns</p>
                {response.missingRequiredColumns?.length ? (
                  <ul className="space-y-1.5">
                    {response.missingRequiredColumns.map((column) => (
                      <li key={column} className="text-sm font-montserrat text-[#b03a3a]">• {column}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm font-montserrat text-[#2f8f5a]">None</p>
                )}
              </div>

              <div>
                <p className="font-montserrat text-sm font-semibold text-[#2d2d2d] mb-2">Missing Optional Columns</p>
                {response.missingOptionalColumns?.length ? (
                  <ul className="space-y-1.5">
                    {response.missingOptionalColumns.map((column) => (
                      <li key={column} className="text-sm font-montserrat text-[#6a625a]">• {column}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm font-montserrat text-[#2f8f5a]">None</p>
                )}
              </div>

              <div>
                <p className="font-montserrat text-sm font-semibold text-[#2d2d2d] mb-2">Suggested Fixes</p>
                {response.suggestions?.length ? (
                  <ul className="space-y-1.5">
                    {response.suggestions.map((suggestion, index) => (
                      <li key={`${suggestion}-${index}`} className="text-sm font-montserrat text-[#6a625a]">• {suggestion}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm font-montserrat text-[#6a625a]">No suggestions returned.</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
