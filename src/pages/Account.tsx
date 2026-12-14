import { type FormEvent, useRef, useState } from "react";
import { createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithEmailAndPassword, updateProfile } from "firebase/auth";
import { Link } from "react-router-dom";
import { useAuth } from "@/i18n/AuthContext";

const getAuthErrorMessage = (error: unknown) => {
  const code = typeof error === "object" && error !== null && "code" in error
    ? String(error.code)
    : "";

  switch (code) {
    case "auth/email-already-in-use":
      return "כבר קיים חשבון עם כתובת הדוא״ל הזו. אפשר להתחבר במקום.";
    case "auth/invalid-email":
      return "כתובת הדוא״ל אינה תקינה.";
    case "auth/weak-password":
      return "הסיסמה צריכה להכיל לפחות 6 תווים.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "כתובת הדוא״ל או הסיסמה שגויות.";
    case "auth/too-many-requests":
      return "בוצעו יותר מדי ניסיונות. נסו שוב מאוחר יותר.";
    case "auth/network-request-failed":
      return "לא הצלחנו להתחבר לרשת. בדקו את החיבור ונסו שוב.";
    default:
      return "לא הצלחנו להשלים את הפעולה. נסו שוב.";
  }
};

const Account = () => {
  const { user, loading, configured, signOutUser, error: authStateError } = useAuth();
  const [isRegistering, setIsRegistering] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const emailInput = useRef<HTMLInputElement>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    setError("");

    if (!configured) {
      setError("ההרשמה עדיין לא הוגדרה. יש לחבר פרויקט Firebase לפי הוראות ההתקנה.");
      return;
    }

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") || "").trim();
    const password = String(formData.get("password") || "");
    const name = String(formData.get("name") || "").trim();

    setBusy(true);
    try {
      const { auth } = await import("@/lib/firebase");
      if (!auth) {
        setError("ההרשמה עדיין לא הוגדרה. יש לחבר פרויקט Firebase לפי הוראות ההתקנה.");
        return;
      }
      if (isRegistering) {
        if (password.length < 6) {
          setError("הסיסמה צריכה להכיל לפחות 6 תווים.");
          return;
        }
        const credential = await createUserWithEmailAndPassword(auth, email, password);
        if (name) {
          await updateProfile(credential.user, { displayName: name });
        }
        setMessage("נרשמתם בהצלחה! אפשר להתחיל לגלות מקומות ואירועים.");
      } else {
        await signInWithEmailAndPassword(auth, email, password);
        setMessage("התחברתם בהצלחה.");
      }
    } catch (submitError) {
      console.error("Account authentication failed.", submitError);
      setError(getAuthErrorMessage(submitError));
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordReset = async () => {
    setMessage("");
    setError("");
    const email = emailInput.current?.value.trim() || "";
    if (!email) {
      setError("הזינו כתובת דוא״ל כדי לקבל קישור לאיפוס סיסמה.");
      return;
    }
    if (!configured) {
      setError("איפוס הסיסמה אינו זמין עד להגדרת Firebase.");
      return;
    }

    setBusy(true);
    try {
      const { auth } = await import("@/lib/firebase");
      if (!auth) {
        setError("איפוס הסיסמה אינו זמין עד להגדרת Firebase.");
        return;
      }
      await sendPasswordResetEmail(auth, email);
      setMessage("אם קיים חשבון עם הכתובת הזו, נשלח אליו קישור לאיפוס הסיסמה.");
    } catch (resetError) {
      console.error("Password reset failed.", resetError);
      setError(getAuthErrorMessage(resetError));
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setError("");
    try {
      await signOutUser();
      setMessage("התנתקתם בהצלחה.");
    } catch (signOutError) {
      console.error("Account sign out failed.", signOutError);
      setError("לא הצלחנו להתנתק. נסו שוב.");
    }
  };

  return (
    <main className="account-page container">
      <section className="account-card">
        <h1>{user ? "החשבון שלי" : isRegistering ? "הצטרפו ל‑AfterWork" : "ברוכים השבים"}</h1>
        <p className="account-intro">
          {user ? "החשבון שלכם מחובר — אפשר לשמור מקומות ולגלות מה קורה בעיר." : "פתחו חשבון כדי להצטרף לקהילה המקומית."}
        </p>

        {!configured && (
          <div className="account-notice" role="status">
            שירות ההרשמה טרם חובר לפרויקט Firebase. אחרי הגדרת הפרויקט, הרשמה והתחברות יפעלו כאן.
          </div>
        )}
        {authStateError && <p className="account-message error" role="alert">{authStateError}</p>}

        {loading ? (
          <p role="status">בודקים את מצב החשבון…</p>
        ) : user ? (
          <div className="account-actions">
            <p>מחוברים בתור <strong>{user.displayName || user.email}</strong></p>
            <Link to="/community" className="account-button">כניסה לאזור האמנים והמקומות</Link>
            <button type="button" className="account-button secondary" onClick={handleSignOut}>התנתקות</button>
            <Link to="/" className="account-link">חזרה למקומות בעיר</Link>
          </div>
        ) : (
          <>
            <form className="event-form account-form" onSubmit={handleSubmit}>
              {isRegistering && (
                <label>שם מלא<input name="name" autoComplete="name" required placeholder="איך לקרוא לכם?" /></label>
              )}
              <label>דוא״ל<input ref={emailInput} name="email" type="email" autoComplete="email" required placeholder="name@example.com" /></label>
              <label>סיסמה<input name="password" type="password" autoComplete={isRegistering ? "new-password" : "current-password"} minLength={6} required placeholder="לפחות 6 תווים" /></label>
              {error && <p className="account-message error" role="alert">{error}</p>}
              {message && <p className="account-message success" role="status">{message}</p>}
              <button className="account-button" type="submit" disabled={busy || loading || !configured}>
                {busy ? "רק רגע…" : isRegistering ? "יצירת חשבון" : "התחברות"}
              </button>
            </form>

            {!isRegistering && (
              <button type="button" className="account-link-button" onClick={handlePasswordReset} disabled={busy || !configured}>
                שכחתם סיסמה?
              </button>
            )}
            <p className="account-switch">
              {isRegistering ? "כבר יש לכם חשבון?" : "עדיין אין לכם חשבון?"}{" "}
              <button type="button" className="account-link-button" onClick={() => {
                setIsRegistering((current) => !current);
                setError("");
                setMessage("");
              }}>
                {isRegistering ? "התחברות" : "הרשמה"}
              </button>
            </p>
          </>
        )}
        {error && user && <p className="account-message error" role="alert">{error}</p>}
        {message && user && <p className="account-message success" role="status">{message}</p>}
      </section>
    </main>
  );
};

export default Account;
