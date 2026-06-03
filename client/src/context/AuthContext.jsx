import { useCallback, useEffect, useMemo, useState } from "react";
import { api, TOKEN_KEY } from "../api/client";
import { AuthContext } from "./AuthContextValue";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);

    if (!token) {
      return;
    }

    api
      .get("/auth/me")
      .then((response) => {
        setUser(response.data.user);
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
      })
      .finally(() => {
        setBooting(false);
      });
  }, []);

  const login = useCallback(async (payload) => {
    const response = await api.post("/auth/login", payload);
    localStorage.setItem(TOKEN_KEY, response.data.token);
    setUser(response.data.user);
  }, []);

  const register = useCallback(async (payload) => {
    const response = await api.post("/auth/register", payload);
    localStorage.setItem(TOKEN_KEY, response.data.token);
    setUser(response.data.user);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      booting,
      login,
      register,
      logout,
    }),
    [booting, login, logout, register, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
