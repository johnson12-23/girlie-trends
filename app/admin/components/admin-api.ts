export const ADMIN_STORAGE_KEY = "girlie_admin_key";

export const getAdminHeaders = (adminKey: string) => ({
  Authorization: `Bearer ${adminKey}`,
  "Content-Type": "application/json",
});

export const adminRequest = async <T>(
  path: string,
  adminKey: string,
  init?: RequestInit,
): Promise<T> => {
  const response = await fetch(path, {
    cache: "no-store",
    ...init,
    headers: {
      ...(init?.headers ?? {}),
      ...getAdminHeaders(adminKey),
    },
  });

  const payload = (await response.json()) as T & { message?: string };

  if (!response.ok) {
    throw new Error(payload.message ?? "Request failed");
  }

  return payload;
};
