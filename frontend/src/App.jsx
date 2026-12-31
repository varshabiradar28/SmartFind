import { useEffect, useState } from "react";
import "./App.css";
import "./testSupabase.js";

import UserDashboard from "./UserDashboard";
import ReportFound from "./ReportFound";
import BrowseItems from "./BrowseItems";
import AIMatches from "./AIMatches";
import AdminDashboard from "./AdminDashboard";
import Auth from "./Auth";
import ReportLost from "./ReportLost";
import { supabase } from "./lib/supabaseClient";
import GenerativeAIMatches from "./GenerativeAIMatches";
import Contact from "./Contact";

const welcomeImage = "/lost-found-welcome.jpg";

function App() {
  const [screen, setScreen] = useState("welcome");
  const [role, setRole] = useState("user");
  const [session, setSession] = useState(null);

  // CHECK LOGIN SESSION
  useEffect(() => {
    let mounted = true;

    async function checkSession() {
      const { data, error } = await supabase.auth.getSession();

      if (error) {
        console.error("Session error:", error.message);
        return;
      }

      if (mounted) {
        setSession(data.session);
      }
    }

    checkSession();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, newSession) => {
        if (!mounted) return;

        setSession(newSession);

        if (event === "SIGNED_IN" && newSession) {
          setScreen("dashboard");
        }

        if (event === "SIGNED_OUT") {
          setRole("user");
          setScreen("home");
        }
      }
    );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // FIRST WELCOME SCREEN
  if (screen === "welcome") {
    return (
      <div
        className="welcome-page"
        style={{
          backgroundImage: `url("${welcomeImage}")`
        }}
      >
        <button
          className="welcome-login-hotspot"
          onClick={() => setScreen("home")}
          aria-label="Login"
          title="Login"
        />
      </div>
    );
  }

  // LOGOUT
  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(error.message);
      return;
    }

    setSession(null);
    setRole("user");
    setScreen("home");
  }

  // CHOOSE ACCOUNT TYPE
  if (screen === "choose-role") {
    return (
      <div className="role-page">
        <button
          className="back-button"
          onClick={() => setScreen("home")}
        >
          ← Back to Home
        </button>

        <div className="role-container">
          <p className="eyebrow">WELCOME TO SMARTFIND</p>
          <h1>Choose Your Account</h1>

          <p className="role-description">
            Select how you want to access SmartFind.
          </p>

          <div className="role-grid">
            <button
              className="role-card admin-role"
              onClick={() => {
                setRole("admin");
                setScreen("login");
              }}
            >
              <span className="role-icon">🛡️</span>
              <h2>Admin Login</h2>
              <p>Manage users, reports and portal activities.</p>
              <span>Continue →</span>
            </button>

            <button
              className="role-card user-role"
              onClick={() => {
                setRole("user");
                setScreen("login");
              }}
            >
              <span className="role-icon">👤</span>
              <h2>User Login</h2>
              <p>Report lost items and find your belongings.</p>
              <span>Continue →</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // LOGIN AND REGISTRATION
  if (screen === "login") {
    return (
      <Auth
        role={role}
        onBack={() => setScreen("choose-role")}
      />
    );
  }

  // ADMIN DASHBOARD
  if (screen === "dashboard" && session && role === "admin") {
    return <AdminDashboard onLogout={handleLogout} />;
  }

  // USER DASHBOARD
  if (screen === "dashboard" && session && role === "user") {
    return (
      <UserDashboard
        onLogout={handleLogout}
        onNavigate={(destination) => setScreen(destination)}
      />
    );
  }

  // REPORT LOST
  if (screen === "report-lost") {
    return (
      <div className="app-page">
        <button
          className="back-button"
          onClick={() => setScreen("dashboard")}
        >
          ← Back to Dashboard
        </button>

        <ReportLost />
      </div>
    );
  }

  // REPORT FOUND
  if (screen === "report-found") {
    return (
      <ReportFound
        onBack={() => setScreen("dashboard")}
      />
    );
  }

  // BROWSE ITEMS
  if (screen === "browse") {
    return (
      <BrowseItems
        onBack={() => setScreen("dashboard")}
      />
    );
  }

  // AI MATCHES
  if (screen === "matches") {
    return (
      <GenerativeAIMatches
        onBack={() => setScreen("dashboard")}
      />
    );
  }

  // CONTACT US
  if (screen === "contact" && session && role === "user") {
    return (
      <div className="app-page">
        <button
          className="back-button"
          onClick={() => setScreen("dashboard")}
        >
          ← Back to Dashboard
        </button>

        <Contact />
      </div>
    );
  }

  // EXISTING SMARTFIND HOMEPAGE
  return (
    <div className="home-page">
      <header className="home-navbar">
        <div className="home-logo">
          SmartFind<span> ✦</span>
        </div>
      </header>

      <main className="home-hero">
        <div className="hero-copy">
          <p className="eyebrow">
            LOST SOMETHING? FOUND SOMETHING?
          </p>

          <h1>
            Lost something?
            <br />
            Let’s find it <span>together.</span>
          </h1>

          <p className="hero-description">
            SmartFind helps reunite people with their lost belongings.
            Share an item, discover possible matches, and help things
            find their way home.
          </p>

          <div className="hero-buttons">
            <button
              className="get-started"
              onClick={() => setScreen("choose-role")}
            >
              Get Started <span>→</span>
            </button>
          </div>

          <p className="hero-note">
            A smarter way to reconnect with what matters.
          </p>
        </div>

        <div className="hero-art">
          <div className="art-circle"></div>

          <div className="art-card">
            <div className="art-top">✦ SMARTFIND ✦</div>

            <div className="object-row">
              <span className="object-bag">🎒</span>
              <span className="object-phone">📱</span>
            </div>

            <div className="object-row second-row">
              <span>🔑</span>
              <span>👛</span>
              <span>🎧</span>
            </div>

            <div className="art-message">
              <span>💗</span>
              <div>
                <strong>Found it!</strong>
                <small>Making happy reunions happen.</small>
              </div>
            </div>
          </div>

          <span className="floating-star star-one">✦</span>
          <span className="floating-star star-two">✧</span>
          <span className="floating-heart">♡</span>
        </div>
      </main>

      <footer className="home-footer">
        © {new Date().getFullYear()} SmartFind · Bringing lost things home
      </footer>
    </div>
  );
}

export default App;