import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import type { User } from "firebase/auth";
import { firebaseConfigured } from "@/lib/firebaseConfig";

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  configured: boolean;
  signOutUser: () => Promise<void>;
  error: string;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(firebaseConfigured);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!firebaseConfigured) {
      setLoading(false);
      return;
    }

    let active = true;
    let unsubscribe: (() => void) | undefined;

    Promise.all([import("@/lib/firebase"), import("firebase/auth")])
      .then(([{ auth }, { onAuthStateChanged }]) => {
        if (!active) return;
        if (!auth) {
          setLoading(false);
          return;
        }
        unsubscribe = onAuthStateChanged(auth, (nextUser) => {
          setUser(nextUser);
          setLoading(false);
          setError("");
        });
      })
      .catch((authError: unknown) => {
        console.error("Firebase authentication could not initialize.", authError);
        if (active) {
          setError("לא הצלחנו להתחבר לשירות החשבונות. בדקו את הגדרות Firebase.");
          setLoading(false);
        }
      });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  const signOutUser = async () => {
    const [{ auth }, { signOut }] = await Promise.all([
      import("@/lib/firebase"),
      import("firebase/auth"),
    ]);
    if (!auth) {
      throw new Error("Firebase is not configured.");
    }
    await signOut(auth);
  };

  return (
    <AuthContext.Provider value={{ user, loading, configured: firebaseConfigured, signOutUser, error }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider.");
  }
  return context;
};
