import { createContext, useContext, useEffect, useState } from "react";
import { api } from "./api.js";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [organization, setOrganization] = useState(null);
  const [loading, setLoading] = useState(true);

  // The session lives in an httpOnly cookie, so ask the server who we are.
  useEffect(() => {
    api
      .get("/auth/me")
      .then((data) => setOrganization(data.organization))
      .catch(() => setOrganization(null))
      .finally(() => setLoading(false));
  }, []);

  const logout = async () => {
    await api.post("/auth/logout").catch(() => {});
    setOrganization(null);
  };

  return <AuthContext.Provider value={{ organization, setOrganization, loading, logout }}>{children}</AuthContext.Provider>;
}
