import type { ApiResponse } from "@/lib/api";

export async function apiGet<T>(path: string): Promise<ApiResponse<T>> {
  const res = await fetch(path, {
    headers: {
      "x-tenant-id": "tenant_demo",
      "x-user-id": "user_demo",
      "x-role": "PURCHASE_MGR",
    },
    cache: "no-store",
  });
  return res.json();
}

export async function apiSend<T>(
  path: string,
  method: "POST" | "PATCH",
  body: unknown
): Promise<ApiResponse<T>> {
  const res = await fetch(path, {
    method,
    headers: {
      "Content-Type": "application/json",
      "x-tenant-id": "tenant_demo",
      "x-user-id": "user_demo",
      "x-role": "PURCHASE_MGR",
    },
    body: JSON.stringify(body),
  });
  return res.json();
}
