import { storage } from "@/src/utils/storage";

const BASE = process.env.EXPO_PUBLIC_BACKEND_URL as string;

let cachedToken: string | null = null;

export async function setToken(token: string | null) {
  cachedToken = token;
  if (token) await storage.secureSet("auth_token", token);
  else await storage.secureRemove("auth_token");
}

export async function getToken(): Promise<string | null> {
  if (cachedToken) return cachedToken;
  const t = await storage.secureGet<string>("auth_token", "");
  cachedToken = t || null;
  return cachedToken;
}

async function request<T>(path: string, opts: RequestInit & { auth?: boolean } = {}): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((opts.headers as Record<string, string>) || {}),
  };
  if (opts.auth !== false) {
    const t = await getToken();
    if (t) headers["Authorization"] = `Bearer ${t}`;
  }
  const res = await fetch(`${BASE}/api${path}`, { ...opts, headers });
  const text = await res.text();
  const data = text ? JSON.parse(text) : {};
  if (!res.ok) {
    const err = new Error(data?.detail || `HTTP ${res.status}`);
    (err as any).status = res.status;
    throw err;
  }
  return data as T;
}

export const api = {
  register: (email: string, password: string, name: string) =>
    request<{ token: string; user: any }>("/auth/register", { method: "POST", body: JSON.stringify({ email, password, name }), auth: false }),
  login: (email: string, password: string) =>
    request<{ token: string; user: any }>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }), auth: false }),
  session: (session_token: string) =>
    request<{ token: string; user: any }>("/auth/session", { method: "POST", body: JSON.stringify({ session_token }), auth: false }),
  me: () => request<any>("/auth/me"),
  logout: () => request<{ ok: boolean }>("/auth/logout", { method: "POST" }),
  updateProfile: (patch: any) => request<any>("/profile", { method: "PUT", body: JSON.stringify(patch) }),
  discover: (params: Record<string, any> = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([_, v]) => v !== undefined && v !== null && v !== "").map(([k, v]) => [k, String(v)])
    ).toString();
    return request<any[]>(`/discover${qs ? `?${qs}` : ""}`);
  },
  swipe: (target_user_id: string, action: "like" | "pass") =>
    request<{ matched: boolean; match_id: string | null; target: any | null }>("/swipe", { method: "POST", body: JSON.stringify({ target_user_id, action }) }),
  matches: () => request<any[]>("/matches"),
  messages: (match_id: string) => request<any[]>(`/messages/${match_id}`),
  sendMessage: (match_id: string, text: string) => request<any>(`/messages/${match_id}`, { method: "POST", body: JSON.stringify({ text }) }),
  verseDaily: () => request<{ date: string; ref: string; text: string }>("/verse/daily"),
  denominations: () => request<string[]>("/denominations"),
};

export const wsUrl = (match_id: string, token: string) => {
  const base = BASE.replace(/^http/, "ws");
  return `${base}/api/ws/chat/${match_id}?token=${encodeURIComponent(token)}`;
};

export const BACKEND_URL = BASE;
