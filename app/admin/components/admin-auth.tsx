"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { ADMIN_STORAGE_KEY } from "./admin-api";

type AdminAuthContextValue = {
  adminKey: string;
  isReady: boolean;
  setAdminKey: (value: string) => void;
  clearAdminKey: () => void;
};

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [adminKey, setAdminKeyState] = useState("");
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem(ADMIN_STORAGE_KEY) ?? "";
    setAdminKeyState(saved);
    setIsReady(true);
  }, []);

  const setAdminKey = (value: string) => {
    setAdminKeyState(value);
    window.localStorage.setItem(ADMIN_STORAGE_KEY, value);
  };

  const clearAdminKey = () => {
    setAdminKeyState("");
    window.localStorage.removeItem(ADMIN_STORAGE_KEY);
  };

  const contextValue = useMemo(
    () => ({
      adminKey,
      isReady,
      setAdminKey,
      clearAdminKey,
    }),
    [adminKey, isReady],
  );

  return <AdminAuthContext.Provider value={contextValue}>{children}</AdminAuthContext.Provider>;
}

export const useAdminAuth = () => {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error("useAdminAuth must be used within AdminAuthProvider");
  }

  return context;
};
