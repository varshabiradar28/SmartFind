import { useState } from "react";
import "./Auth.css";
import { supabase } from "./lib/supabaseClient";

function Auth({ role = "user", onBack }) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [loading, setLoading] = useState(false);

  const isAdmin = role === "admin";
  const ADMIN_EMAIL = "project123@gmail.com";

  async function handleSubmit(event) {
    event.preventDefault();

    setMessage("");
    setMessageType("");

    const cleanEmail = email.trim().toLowerCase();

    // Only the authorized email can access Admin Login
    if (isAdmin && cleanEmail !== ADMIN_EMAIL) {
      setMessage("This email is not authorized for Admin Login.");
      setMessageType("error");
      return;
    }

    // Prevent the admin account from using User Login
    if (!isAdmin && cleanEmail === ADMIN_EMAIL) {
      setMessage("Please use Admin Login for this account.");
      setMessageType("error");
      return;
    }

    // Admin account is for login only, not public registration
    if (isAdmin && !isLogin) {
      setMessage("Admin registration is not available.");
      setMessageType("error");
      return;
    }

    setLoading(true);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password: password
        });

        if (error) {
          throw error;
        }

        setMessage("Login successful! Welcome to SmartFind.");
        setMessageType("success");

      } else {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password: password
        });

        if (error) {
          throw error;
        }

        if (data.session) {
          setMessage("Account created successfully! Welcome to SmartFind.");
        } else {
          setMessage(
            "Registration submitted. Please check your Supabase email confirmation settings."
          );
        }

        setMessageType("success");
        setPassword("");
      }

    } catch (error) {
      setMessage(error.message || "Something went wrong. Please try again.");
      setMessageType("error");

    } finally {
      setLoading(false);
    }
  }

  function handleSwitch() {
    setIsLogin((previous) => !previous);
    setMessage("");
    setMessageType("");
    setPassword("");
    setShowPassword(false);
  }

  return (
    <div
      className={`sf-reference-screen ${
        isAdmin ? "sf-reference-admin" : "sf-reference-user"
      }`}
    >
      <div className="sf-reference-card">

        {/* LEFT SIDE - LOGIN FORM */}

        <section className="sf-reference-form-side">

          {onBack && (
            <button
              className="sf-reference-back"
              type="button"
              onClick={onBack}
            >
              ← Back to Account Selection
            </button>
          )}

          <div className="sf-reference-brand">
            ✦ SMARTFIND
          </div>

          <div className="sf-reference-form-content">

            <div className="sf-reference-role">
              {isAdmin ? "Admin Access" : "User Access"}
            </div>

            <p className="sf-reference-eyebrow">
              WELCOME TO SMARTFIND
            </p>

            <h1>
              {isLogin ? "Welcome back!" : "Create an account"}
            </h1>

            <p className="sf-reference-description">
              {isLogin
                ? isAdmin
                  ? "Sign in to manage and monitor your SmartFind portal."
                  : "Sign in to continue your SmartFind journey."
                : "Join SmartFind and help lost things find their way home."}
            </p>

            {/* AUTHENTICATION FORM */}

            <form
              className="sf-reference-form"
              onSubmit={handleSubmit}
            >

              <label htmlFor="sf-reference-email">
                Email address
              </label>

              <input
                id="sf-reference-email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
              />

              <label htmlFor="sf-reference-password">
                Password
              </label>

              {/* PASSWORD FIELD WITH SHOW/HIDE EYE */}

              <div className="sf-reference-password-wrap">

                <input
                  id="sf-reference-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete={
                    isLogin ? "current-password" : "new-password"
                  }
                  minLength={8}
                  required
                />

                <button
                  type="button"
                  className="sf-reference-password-toggle"
                  onClick={() =>
                    setShowPassword((previous) => !previous)
                  }
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                  title={
                    showPassword ? "Hide password" : "Show password"
                  }
                >
                  {showPassword ? "🙈" : "👁"}
                </button>

              </div>

              {/* SUBMIT BUTTON */}

              <button
                className="sf-reference-submit"
                type="submit"
                disabled={loading}
              >
                {loading
                  ? "Please wait..."
                  : isLogin
                    ? "Log in →"
                    : "Create account →"}
              </button>

            </form>

            {/* SUCCESS OR ERROR MESSAGE */}

            {message && (
              <p
                className={`sf-reference-message ${
                  messageType === "error"
                    ? "sf-reference-error"
                    : "sf-reference-success"
                }`}
                role="status"
              >
                {message}
              </p>
            )}

            {/* LOGIN / REGISTRATION SWITCH */}

            {!isAdmin && (
              <div className="sf-reference-switch">

                <span>
                  {isLogin
                    ? "Don't have an account?"
                    : "Already have an account?"}
                </span>

                <button
                  type="button"
                  onClick={handleSwitch}
                >
                  {isLogin ? "Sign up" : "Log in"}
                </button>

              </div>
            )}

            <p className="sf-reference-security">
              ✧ Your SmartFind account is securely protected.
            </p>

          </div>
        </section>

        {/* RIGHT SIDE - IMAGE AND BRANDING */}

        <section className="sf-reference-photo">

          <div className="sf-reference-photo-overlay">

            <span className="sf-reference-photo-tag">
              LOST. FOUND. RECONNECTED.
            </span>

            <h2>
              Every lost item
              <br />
              has a way <span>home.</span>
            </h2>

            <p>
              Bringing people and their belongings together
              with smarter technology.
            </p>

            <div className="sf-reference-photo-bottom">
              SMARTFIND · FIND WHAT MATTERS
            </div>

          </div>
        </section>

      </div>
    </div>
  );
}

export default Auth;