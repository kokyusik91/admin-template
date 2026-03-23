import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import type { ReactNode } from "react";
import { api, STORAGE_KEYS } from "./api";
import type { AdminUser } from "./api";

interface AuthState {
  user: AdminUser | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const DEV_USER: AdminUser = {
  id: "dev",
  nickname: "Dev Admin",
  email: "dev@localhost",
  role: "admin",
  avatarUrl: null,
};

const isDev = import.meta.env.DEV;

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(isDev ? DEV_USER : null);
  const [accessToken, setAccessToken] = useState<string | null>(
    isDev ? "dev-token" : null,
  );
  const [isLoading, setIsLoading] = useState(!isDev);

  useEffect(() => {
    if (isDev) return;
    const token = localStorage.getItem(STORAGE_KEYS.accessToken);
    const storedUser = localStorage.getItem(STORAGE_KEYS.user);
    if (token && storedUser) {
      try {
        setAccessToken(token);
        setUser(JSON.parse(storedUser) as AdminUser);
      } catch {
        localStorage.removeItem(STORAGE_KEYS.accessToken);
        localStorage.removeItem(STORAGE_KEYS.refreshToken);
        localStorage.removeItem(STORAGE_KEYS.user);
      }
    }
    setIsLoading(false);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const result = await api.adminLogin(email, password);
    const {
      user: loggedInUser,
      accessToken: newToken,
      refreshToken: newRefresh,
    } = result.data;
    localStorage.setItem(STORAGE_KEYS.accessToken, newToken);
    localStorage.setItem(STORAGE_KEYS.refreshToken, newRefresh);
    localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(loggedInUser));
    setAccessToken(newToken);
    setUser(loggedInUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEYS.accessToken);
    localStorage.removeItem(STORAGE_KEYS.refreshToken);
    localStorage.removeItem(STORAGE_KEYS.user);
    setAccessToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        isAuthenticated: !!accessToken && !!user,
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
