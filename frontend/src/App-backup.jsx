import { useEffect, useState } from "react";
import "./App.css";
import "./testSupabase.js";

import Auth from "./Auth.jsx";
import ReportLost from "./ReportLost.jsx";
import { supabase } from "./lib/supabaseClient.js";

function App() {
  const [screen, setScreen] = useState("home");
  const [session, setSession] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (data.session) setScreen("dashboard");
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession);
        if (newSession) {
          setScreen("dashboard");
        } else {
          setScreen("home");
        }
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  async function handleLogout() {
    await supabase.auth.signOut();
    setSession(null);
    setScreen("home");
  }

  if (screen === "login") {
    return (
      <div className="app-page">
        <button className="back-button" onClick={() => setScreen("home")}>
          ← Back to Home
        </button>
        <div className="auth-area">
          <Auth />
        </div>
      </div>
    );
  }

  if (screen === "dashboard" && session) {
    return (
      <div className="dashboard-page">
        <header className="dashboard-navbar">
          <button className="brand-button" onClick={() => setScreen("dashboard")}>
            SmartFind
          </button>
          <button className="logout-button" onClick={handleLogout}>
            Logout
          </button>
        </header>

        <main className="dashboard-content">
          <p className="eyebrow">YOUR SMARTFIND SPACE</p>
          <h1>Welcome to your Dashboard!</h1>
          <p className="dashboard-intro">
            What would you like to do today?
          </p>

          <div className="dashboard-grid">
            <button className="dashboard-card pink-card" onClick={() => setScreen("report-lost")}>
              <span className="dashboard-icon">🎒</span>
              <h2>Report Lost</h2>
              <p>Tell us about something you lost.</p>
              <span className="card-link">Open →</span>
            </button>

            <button className="dashboard-card blue-card" onClick={() => setScreen("report-found")}>
              <span className="dashboard-icon">🔑</span>
              <h2>Report Found</h2>
              <p>Report an item you found.</p>
              <span className="card-link">Open →</span>
            </button>

            <button className="dashboard-card purple-card" onClick={() => setScreen("browse")}>
              <span className="dashboard-icon">🔍</span>
              <h2>Browse Items</h2>
              <p>Explore lost and found listings.</p>
              <span className="card-link">Open →</span>
            </button>

            <button className="dashboard-card peach-card" onClick={() => setScreen("matches")}>
              <span className="dashboard-icon">✨</span>
              <h2>AI Matches</h2>
              <p>See possible matches for your items.</p>
              <span className="card-link">Open →</span>
            </button>
          </div>
        </main>
      </div>
    );
  }

  if (screen === "report-lost") {
    return (
      <div className="app-page">
        <button className="back-button" onClick={() => setScreen("dashboard")}>
          ← Back to Dashboard
        </button>
        <ReportLost />
      </div>
    );
  }

  if (screen === "report-found" || screen === "browse" || screen === "matches") {
    const pageTitles = {
      "report-found": "Report a Found Item",
      browse: "Browse Items",
      matches: "AI Matches",
    };

    return (
      <div className="simple-page">
        <button className="back-button" onClick={() => setScreen("dashboard")}>
          ← Back to Dashboard
        </button>
        <div className="coming-card">
          <span className="dashboard-icon">🌸</span>
          <h1>{pageTitles[screen]}</h1>
          <p>This section will be built next.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="home-page">
      <header className="home-navbar">
        <div className="home-logo">SmartFind<span> ✦</span></div>
        <button className="nav-login" onClick={() => setScreen("login")}>
          Login
        </button>
      </header>

      <main className="home-hero">
        <div className="hero-copy">
          <p className="eyebrow">LOST SOMETHING? FOUND SOMETHING?</p>
          <h1>Lost something?<br />Let’s find it <span>together.</span></h1>
          <p className="hero-description">
            SmartFind helps reunite people with their lost belongings.
            Share an item, discover possible matches, and help things
            find their way home.
          </p>
          <div className="hero-buttons">
            <button className="get-started" onClick={() => setScreen("login")}>
              Get Started <span>→</span>
            </button>
            <button className="learn-button" onClick={() => setScreen("login")}>
              Login to SmartFind
            </button>
          </div>
          <p className="hero-note">A smarter way to reconnect with what matters.</p>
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