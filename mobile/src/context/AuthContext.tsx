import React, { createContext, useState, useEffect, useContext } from "react";
import api, { setAccessToken } from "../services/api";
import { getSecure, saveSecure, deleteSecure } from "../utils/secureStore";

interface User {
  id: string;
  email: string;
  role: "Admin" | "Manager" | "Viewer";
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const storedToken = await getSecure("refreshToken");
        if (storedToken) {
          const res = await api.post("/auth/refresh");
          const { accessToken, refreshToken: newRefreshToken, user: userData } = res.data.data;
          
          setAccessToken(accessToken);
          await saveSecure("refreshToken", newRefreshToken);
          setUser(userData);
        }
      } catch (err) {
        // Revoke stored session if silent refresh fails
        await deleteSecure("refreshToken");
        setAccessToken(null);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api.post("/auth/login", { email, password });
    const { accessToken, refreshToken, user: userData } = res.data.data;
    
    setAccessToken(accessToken);
    await saveSecure("refreshToken", refreshToken);
    setUser(userData);
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      await deleteSecure("refreshToken");
      setAccessToken(null);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
