const RAW_BASE = process.env.NEXT_PUBLIC_API_URL || "https://api.80.71.226.126.nip.io/api/v1";

export const API_BASE = RAW_BASE.replace(/\/+$/, "");

const TOKEN_KEY = "jwt_token";

export const tokenStore = {
  get(): string {
    if (typeof window === "undefined") return "";
    try {
      return window.localStorage.getItem(TOKEN_KEY) || "";
    } catch {
      return "";
    }
  },
  set(token: string) {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* storage disabled */
    }
  },
  clear() {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* storage disabled */
    }
  },
};

export class ApiError extends Error {
  status: number;
  code: string;
  fields: Record<string, string>;

  constructor(
    message: string,
    status = 0,
    code = "NETWORK_ERROR",
    fields: Record<string, string> = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  auth?: boolean;
  signal?: AbortSignal;
};

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, auth = true, signal } = options;
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = tokenStore.get();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (reason) {
    if ((reason as Error)?.name === "AbortError") throw reason;
    throw new ApiError("Не удалось связаться с сервером. Проверьте соединение.");
  }

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  const payload = text ? safeJson(text) : null;

  if (!response.ok) {
    const message =
      (payload && typeof payload.message === "string" && payload.message) ||
      `Ошибка запроса (${response.status})`;
    const code = (payload && typeof payload.code === "string" && payload.code) || "HTTP_ERROR";
    const fields = (payload && typeof payload.fields === "object" && payload.fields) || {};
    if (response.status === 401) tokenStore.clear();
    throw new ApiError(message, response.status, code, fields as Record<string, string>);
  }

  return payload as T;
}

export async function apiList<T>(path: string): Promise<T[]> {
  const data = await api<{ items?: T[] } | T[]>(path);
  if (Array.isArray(data)) return data;
  return data?.items ?? [];
}

function safeJson(text: string): Record<string, unknown> | null {
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function uploadDataUrl(dataUrl: string): Promise<string> {
  if (!dataUrl.startsWith("data:")) return dataUrl;
  const token = tokenStore.get();
  const blob = await (await fetch(dataUrl)).blob();
  const body = new FormData();
  body.append("file", blob, "image.png");
  let response: Response;
  try {
    response = await fetch(`${API_BASE}/uploads`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body,
    });
  } catch {
    throw new ApiError("Не удалось загрузить изображение");
  }
  if (!response.ok) {
    const payload = safeJson(await response.text());
    throw new ApiError(
      (payload && typeof payload.message === "string" && payload.message) ||
        "Не удалось загрузить изображение",
      response.status,
    );
  }
  const payload = (await response.json()) as { url: string };
  return payload.url;
}
