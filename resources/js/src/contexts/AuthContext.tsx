import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { apiClient, clearAuthToken, getApiErrorMessage, getAuthToken, setAuthToken } from "@/api/client";

export type UserRole = "worker" | "employer" | "admin" | "super_admin";

interface AuthUser {
  id: string;
  email: string;
}

interface AuthSession {
  access_token: string;
}

export interface Profile {
  id: string;
  user_id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone?: string;
  avatar_url?: string;
  company_name?: string;
  bio?: string;
  skills?: string[];
  certifications?: string[];
  is_verified: boolean;
  created_at: string;
  updated_at: string;
}

interface AuthContextType {
  user: AuthUser | null;
  session: AuthSession | null;
  profile: Profile | null;
  role: UserRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ error: Error | null; mfaRequired?: boolean; challenge?: string }>;
  completeMfa: (payload: { token: string; user: any }) => void;
  signup: (data: SignupData) => Promise<{ error: Error | null }>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

interface SignupData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  companyName?: string;
  referralCode?: string;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const applyMe = (payload: any, token?: string) => {
    const resolvedToken = token ?? getAuthToken() ?? "";

    setSession(resolvedToken ? { access_token: resolvedToken } : null);

    if (payload?.id && payload?.email) {
      setUser({ id: String(payload.id), email: String(payload.email) });
    } else {
      setUser(null);
    }

    const roleValue: string | null = payload?.role ?? (Array.isArray(payload?.roles) ? payload.roles[0] : null);
    setRole(roleValue ? (roleValue as UserRole) : null);
    setProfile(payload?.profile ?? null);
  };

  const fetchMe = async () => {
    const token = getAuthToken();
    if (!token) {
      applyMe(null, "");
      return;
    }

    const res = await apiClient.get("/auth/me");
    applyMe(res?.data?.data, token);
  };

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        await fetchMe();
      } catch {
        if (!cancelled) {
          clearAuthToken();
          applyMe(null, "");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const login = async (email: string, password: string) => {
    try {
      const res = await apiClient.post("/auth/login", { email, password });
      const token = res?.data?.data?.token;
      const me = res?.data?.data?.user;

      if (!token) {
        if (res?.data?.data?.mfa_required && res?.data?.data?.challenge) {
          return { error: null, mfaRequired: true, challenge: String(res.data.data.challenge) };
        }
        return { error: new Error("Login failed.") };
      }

      setAuthToken(token);
      applyMe(me, token);
      return { error: null };
    } catch (error) {
      return { error: new Error(getApiErrorMessage(error)) };
    }
  };

  const signup = async (data: SignupData) => {
    try {
      const res = await apiClient.post("/auth/register", {
        email: data.email,
        password: data.password,
        first_name: data.firstName,
        last_name: data.lastName,
        role: data.role,
        company_name: data.companyName || null,
        referral_code: data.referralCode || null,
      });

      const token = res?.data?.data?.token;
      const me = res?.data?.data?.user;

      if (token) {
        setAuthToken(token);
        applyMe(me, token);
      }

      return { error: null };
    } catch (error) {
      return { error: new Error(getApiErrorMessage(error)) };
    }
  };

  const completeMfa = (payload: { token: string; user: any }) => {
    setAuthToken(payload.token);
    applyMe(payload.user, payload.token);
  };

  const logout = async () => {
    try {
      await apiClient.post("/auth/logout");
    } catch {
      // ignore
    }

    clearAuthToken();
    setUser(null);
    setSession(null);
    setProfile(null);
    setRole(null);
  };

  const refreshProfile = async () => {
    try {
      await fetchMe();
    } catch {
      // ignore
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        role,
        isAuthenticated: !!user,
        isLoading,
        login,
        signup,
        logout,
        refreshProfile,
        completeMfa,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
