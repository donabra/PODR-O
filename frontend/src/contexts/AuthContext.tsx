import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api, setToken, getToken } from "@/src/api/client";

type User = {
  user_id: string;
  email: string;
  name: string;
  age?: number;
  gender?: string;
  looking_for?: string;
  denomination?: string;
  faith_level?: string;
  bio?: string;
  favorite_verse?: string;
  favorite_verse_ref?: string;
  photos?: string[];
  city?: string;
  country?: string;
  onboarded?: boolean;
};

type Ctx = {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name: string) => Promise<void>;
  signInWithSession: (sessionToken: string) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
  updateUser: (patch: Partial<User>) => Promise<void>;
};

const AuthCtx = createContext<Ctx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const t = await getToken();
      if (!t) {
        setUser(null);
        return;
      }
      const me = await api.me();
      setUser(me);
    } catch {
      await setToken(null);
      setUser(null);
    }
  }, []);

  useEffect(() => {
    (async () => {
      await refresh();
      setLoading(false);
    })();
  }, [refresh]);

  const signIn = async (email: string, password: string) => {
    const { token, user } = await api.login(email, password);
    await setToken(token);
    setUser(user);
  };
  const signUp = async (email: string, password: string, name: string) => {
    const { token, user } = await api.register(email, password, name);
    await setToken(token);
    setUser(user);
  };
  const signInWithSession = async (sessionToken: string) => {
    const { token, user } = await api.session(sessionToken);
    await setToken(token);
    setUser(user);
  };
  const signOut = async () => {
    try { await api.logout(); } catch {}
    await setToken(null);
    setUser(null);
  };
  const updateUser = async (patch: Partial<User>) => {
    const u = await api.updateProfile(patch);
    setUser(u);
  };

  return (
    <AuthCtx.Provider value={{ user, loading, signIn, signUp, signInWithSession, signOut, refresh, updateUser }}>
      {children}
    </AuthCtx.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
