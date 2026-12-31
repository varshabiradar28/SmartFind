import { useEffect, useState } from "react";
import { supabase } from "./lib/supabaseClient";
import "./UserDashboard.css";
import EditReport from "./EditReport";
import Claims from "./Claims.jsx";
import MyClaims from "./MyClaims";
import Notifications from "./Notifications";


export default function UserDashboard({ onNavigate, onLogout }) {
  const [user, setUser] = useState(null);
  const [name, setName] = useState("SmartFind User");
  const [active, setActive] = useState("Overview");
  const [lostCount, setLostCount] = useState(0);
  const [foundCount, setFoundCount] = useState(0);
  const [reports, setReports] = useState([]);
  const [editingReport, setEditingReport] = useState(null);
  const [lostReports, setLostReports] = useState([]);
const [foundReports, setFoundReports] = useState([]);
  const [notifications, setNotifications] = useState([]);
const [notificationLoading, setNotificationLoading] = useState(false);
const [notificationSoundOn, setNotificationSoundOn] = useState(() => {
  return localStorage.getItem("sfNotificationSound") !== "false";
});
const unreadNotificationCount = notifications.filter(
  (item) => !item.is_read
).length;
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let activeComponent = true;

    async function loadDashboard() {
      setLoading(true);

      try {
        const { data, error } = await supabase.auth.getUser();

        if (error) throw error;

        const currentUser = data?.user;

        if (!currentUser) {
          if (activeComponent) {
            setMessage("Please log in to view your dashboard.");
            setLoading(false);
          }
          return;
        }

        if (!activeComponent) return;

        setUser(currentUser);

        let displayName =
          currentUser.user_metadata?.full_name ||
          currentUser.user_metadata?.name ||
          currentUser.email?.split("@")[0] ||
          "SmartFind User";

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("full_name")
          .eq("id", currentUser.id)
          .maybeSingle();

        if (!profileError && profile?.full_name) {
          displayName = profile.full_name;
        }

        if (activeComponent) setName(displayName);
const results = await Promise.all([
  // 1. Count all lost items
supabase
  .from("lost_items")
  .select("id", { count: "exact", head: true })
  .eq("user_id", currentUser.id),

// 2. Count all found items
supabase
  .from("found_items")
  .select("id", { count: "exact", head: true })
  .eq("user_id", currentUser.id),

// 3. Fetch all lost items with their uploaded images
supabase
  .from("lost_items")
  .select("id,item_name,category,description,location,image_url,created_at,lost_date")
  .eq("user_id", currentUser.id)
  .order("created_at", { ascending: false }),
  // 4. Fetch all found items with their uploaded images
  supabase
    .from("found_items")
    .select("id,item_name,category,location,image_url,created_at,found_date")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false })
]);

if (!activeComponent) return;

const [lostCountResult, foundCountResult, lostResult, foundResult] =
  results;        

        if (lostCountResult.error) {
          console.error("Lost item count:", lostCountResult.error.message);
        } else {
          setLostCount(lostCountResult.count || 0);
        }

        if (foundCountResult.error) {
          console.error("Found item count:", foundCountResult.error.message);
        } else {
          setFoundCount(foundCountResult.count || 0);
        }

        if (lostResult.error) {
          console.error("Lost reports:", lostResult.error.message);
        }

        if (foundResult.error) {
          console.error("Found reports:", foundResult.error.message);
        }

      const lostItems = (lostResult.data || []).map((item) => ({
  ...item,
  reportType: "Lost Item",
}));

const foundItems = (foundResult.data || []).map((item) => ({
  ...item,
  reportType: "Found Item",
}));

const allReports = [...lostItems, ...foundItems]
  .sort(
    (a, b) =>
      new Date(b.created_at).getTime() -
      new Date(a.created_at).getTime()
  )
  .slice(0, 8);

setLostReports(lostItems);
setFoundReports(foundItems);
setReports(allReports);
        if (
          lostCountResult.error ||
          foundCountResult.error ||
          lostResult.error ||
          foundResult.error
        ) {
          setMessage(
            "Some report information could not be loaded. Check your Supabase table permissions."
          );
        }
      } catch (error) {
        console.error("Dashboard error:", error);

        if (activeComponent) {
          setMessage(error.message || "Unable to load dashboard.");
        }
      } finally {
        if (activeComponent) setLoading(false);
      }
    }

    loadDashboard();

    return () => {
      activeComponent = false;
    };
  }, []);
  useEffect(() => {
  if (!user?.id) return;

  let mounted = true;

  async function loadNotifications() {
    setNotificationLoading(true);

    const { data, error } = await supabase
      .from("notifications")
      .select("id,title,message,is_read,created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Notifications error:", error.message);
    } else if (mounted) {
      setNotifications(data || []);
    }

    if (mounted) setNotificationLoading(false);
  }

  loadNotifications();

  const channel = supabase
    .channel(`user-notifications-${user.id}`)
   .on(
  "postgres_changes",
  {
    event: "INSERT",
    schema: "public",
    table: "notifications",
    filter: `user_id=eq.${user.id}`,
  },
  () => {
    if (notificationSoundOn) {
      playNotificationSound();
    }
    loadNotifications();
  }
)
    .subscribe();

  return () => {
    mounted = false;
    supabase.removeChannel(channel);
  };
}, [user?.id, notificationSoundOn]);

async function markNotificationRead(id) {
  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    console.error("Unable to mark notification as read:", error.message);
    return;
  }

  setNotifications((previous) =>
    previous.map((item) =>
      item.id === id ? { ...item, is_read: true } : item
    )
  );
}
function playNotificationSound() {
  if (!notificationSoundOn) return;

  try {
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) return;

    const audio = new AudioContextClass();
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();

    oscillator.connect(gain);
    gain.connect(audio.destination);

    oscillator.frequency.value = 880;
    oscillator.type = "sine";

    gain.gain.setValueAtTime(0.2, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      audio.currentTime + 0.5
    );

    oscillator.start();
    oscillator.stop(audio.currentTime + 0.5);

    oscillator.onended = () => audio.close();
  } catch (error) {
    console.error("Notification sound error:", error);
  }
}

useEffect(() => {
  localStorage.setItem(
    "sfNotificationSound",
    String(notificationSoundOn)
  );
}, [notificationSoundOn]);
  const firstName = name.trim().split(/\s+/)[0] || "User";

  function navigate(screen) {
    setMessage("");

    if (typeof onNavigate === "function") {
      onNavigate(screen);
    } else {
      setMessage("This page will be connected in the next setup step.");
    }
  }

  function openSection(section) {
    setActive(section);
    setMessage("");
  }

  async function logout() {
    if (typeof onLogout === "function") {
      onLogout();
      return;
    }

    const { error } = await supabase.auth.signOut();

    if (error) setMessage(error.message);
  }

  function formatDate(value) {
    if (!value) return "Date unavailable";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "Date unavailable";

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  const menuItems = [
    { label: "Overview", icon: "⌂" },
    { label: "My Reports", icon: "▤" },
    { label: "Notifications", icon: "🔔" },
    { label: "My Profile", icon: "◎" },
    { label: "Settings", icon: "⚙" },
    { label: "Lost List", icon: "⌕" },
{ label: "Found List", icon: "◇" },
  ];
  async function deleteReport(report) {
  const confirmed = window.confirm(
    `Are you sure you want to delete "${report.item_name}"?`
  );

  if (!confirmed) return;

  const itemType =
    report.reportType === "Lost Item" ? "lost" : "found";

  const tableName =
    itemType === "lost" ? "lost_items" : "found_items";

  try {
    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError) throw authError;

    const currentUser = authData?.user;

    if (!currentUser) {
      throw new Error("Please log in again.");
    }

    const { error } = await supabase
      .from(tableName)
      .delete()
      .eq("id", report.id)
      .eq("user_id", currentUser.id);

    if (error) throw error;

    setReports((previous) =>
      previous.filter(
        (item) =>
          !(
            item.id === report.id &&
            item.reportType === report.reportType
          )
      )
    );

    if (itemType === "lost") {
      setLostReports((previous) =>
        previous.filter((item) => item.id !== report.id)
      );

      setLostCount((previous) => Math.max(0, previous - 1));
    } else {
      setFoundReports((previous) =>
        previous.filter((item) => item.id !== report.id)
      );

      setFoundCount((previous) => Math.max(0, previous - 1));
    }

    setMessage("Report deleted successfully!");
  } catch (error) {
    setMessage(error.message || "Unable to delete report.");
  }
}

  function renderReports() {
    if (loading) {
      return <div className="sf-user-empty">Loading your reports...</div>;
    }

    if (reports.length === 0) {
      return (
        <div className="sf-user-empty">
          <span className="sf-user-empty-icon">◇</span>
          <strong>No reports submitted yet</strong>
          <p>Your lost and found reports will appear here.</p>
          <button
            type="button"
            onClick={() => navigate("report-lost")}
          >
            Create your first report
          </button>
        </div>
      );
    }

    return (
      <div className="sf-user-report-list">
        {reports.map((report) => (
          <article
            className="sf-user-report-row"
            key={`${report.reportType}-${report.id}`}
          >
            <div className="sf-user-report-icon">
              {report.reportType === "Lost Item" ? "⌕" : "◇"}
            </div>

            <div className="sf-user-report-details">
              <strong>{report.item_name || "Unnamed item"}</strong>
              <span>
                {report.reportType} · {report.category || "Other"}
              </span>
             <small>{report.location || "Location not provided"}</small>

{active === "My Reports" && (
  <div className="sf-report-actions">
    <button
      type="button"
      className="sf-report-edit-button"
      onClick={() => {
        setEditingReport({
          item: report,
          itemType: report.reportType === "Lost Item" ? "lost" : "found",
          reportType: report.reportType,
        });
        setActive("Edit Report");
      }}
    >
      ✎ Edit
    </button>

    <button
      type="button"
      className="sf-report-delete-button"
      onClick={() => deleteReport(report)}
    >
      🗑 Delete
    </button>
  </div>
)}
            </div>

            <time>{formatDate(report.created_at)}</time>
          </article>
        ))}
      </div>
    );
  }

  return (
    <div className="sf-user-app">
      <aside className="sf-user-sidebar">
        <div className="sf-user-brand">
          <div className="sf-user-brand-icon">✦</div>
          <div>
            <strong>SmartFind</strong>
            <span>USER COMMUNITY</span>
          </div>
        </div>

        <p className="sf-user-menu-label">WORKSPACE</p>

        <nav className="sf-user-menu">
          {menuItems.map((item) => (
            <button
              type="button"
              key={item.label}
              className={
                active === item.label
                  ? "sf-user-menu-item selected"
                  : "sf-user-menu-item"
              }
              onClick={() => openSection(item.label)}
            >
              <span className="sf-user-menu-icon">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <p className="sf-user-menu-label sf-user-action-label">
          QUICK ACTIONS
        </p>

        <button
          type="button"
          className="sf-user-menu-item"
          onClick={() => navigate("report-lost")}
        >
          <span className="sf-user-menu-icon">＋</span>
          <span>Report Lost Item</span>
        </button>

        <button
          type="button"
          className="sf-user-menu-item"
          onClick={() => navigate("report-found")}
        >
          <span className="sf-user-menu-icon">◇</span>
          <span>Report Found Item</span>
        </button>

        <button
          type="button"
          className="sf-user-menu-item"
          onClick={() => navigate("browse")}
        >
          <span className="sf-user-menu-icon">⌕</span>
          <span>Browse Items</span>
        </button>

        <button
          type="button"
          className="sf-user-menu-item"
          onClick={() => navigate("matches")}
        >
          <span className="sf-user-menu-icon">✧</span>
          <span>AI Matches</span>
        </button>
        <button
  type="button"
  className="sf-user-menu-item"
  onClick={() => navigate("contact")}
>
  <span className="sf-user-menu-icon">📞</span>
  <span>Contact Us</span>
</button>

        <div className="sf-user-sidebar-bottom">
          <div className="sf-user-help">
            <span>✦</span>
            <strong>We're here to help</strong>
            <p>Every little detail can help bring an item home.</p>
          </div>

          <button
            type="button"
            className="sf-user-logout"
            onClick={logout}
          >
            <span>↪</span> Log out
          </button>
        </div>
      </aside>

      <main className="sf-user-main">
        <header className="sf-user-topbar">
          <div className="sf-user-breadcrumb">
            <span>SMARTFIND</span>
            <span>/</span>
            <strong>{active}</strong>
          </div>
          <button
  type="button"
  onClick={() => openSection("Notifications")}
  aria-label="Open notifications"
  style={{
    position: "relative",
    border: "1px solid #e8dce0",
    background: "#ffffff",
    borderRadius: "12px",
    width: "44px",
    height: "44px",
    cursor: "pointer",
    fontSize: "22px",
    color: "#9b4558",
    marginRight: "14px",
  }}
>
  ♧
  {unreadNotificationCount > 0 && (
    <span
      style={{
        position: "absolute",
        top: "-6px",
        right: "-6px",
        background: "#e63946",
        color: "#ffffff",
        borderRadius: "50%",
        minWidth: "19px",
        height: "19px",
        fontSize: "11px",
        fontWeight: "bold",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "2px",
      }}
    >
      {unreadNotificationCount}
    </span>
  )}
</button>

          <div className="sf-user-account">
            <span className="sf-user-online-dot" />
            <span className="sf-user-online-text">Account active</span>
            <div className="sf-user-avatar">
              {firstName.charAt(0).toUpperCase()}
            </div>
            <div className="sf-user-account-name">
              <strong>{name}</strong>
              <span>Community Member</span>
            </div>
          </div>
        </header>

        <div className="sf-user-content">
          {message && (
            <div className="sf-user-message" role="status">
              {message}
            </div>
          )}

          {active === "Overview" && (
            <>
              <section className="sf-user-hero">
                <div className="sf-user-hero-copy">
                  <span className="sf-user-eyebrow">
                    ✦ YOUR SMARTFIND SPACE
                  </span>

                  <h1>
                    Welcome back,
                    <br />
                    <span>{firstName}!</span>
                  </h1>

                  <p>
                    Every belonging has a story. Let's help lost things
                    find their way home.
                  </p>

                  <div className="sf-user-hero-actions">
                    <button
                      type="button"
                      className="sf-user-primary-button"
                      onClick={() => navigate("report-lost")}
                    >
                      + Report Lost Item
                    </button>

                    <button
                      type="button"
                      className="sf-user-outline-button"
                      onClick={() => navigate("browse")}
                    >
                      Explore Items →
                    </button>
                  </div>
                </div>

                <div className="sf-user-hero-art" aria-hidden="true">
                  <div className="sf-user-art-ring ring-one" />
                  <div className="sf-user-art-ring ring-two" />
                  <div className="sf-user-art-center">⌕</div>
                  <div className="sf-user-art-float art-float-one">♡</div>
                  <div className="sf-user-art-float art-float-two">✦</div>
                  <div className="sf-user-art-caption">
                    LOST · FOUND · RECONNECTED
                  </div>
                </div>
              </section>

              <section className="sf-user-section">
                <div className="sf-user-section-heading">
                  <div>
                    <span className="sf-user-eyebrow">YOUR ACTIVITY</span>
                    <h2>Dashboard Overview</h2>
                    <p>Your personal SmartFind activity summary.</p>
                  </div>
                  <span className="sf-user-live-label">
                    <span /> SUPABASE DATA
                  </span>
                </div>

                <div className="sf-user-stats">
                  <article className="sf-user-stat-card lost-stat">
                    <div className="sf-user-stat-top">
                      <span>⌕</span>
                      <small>MY REPORTS</small>
                    </div>
                    <strong>{loading ? "…" : lostCount}</strong>
                    <h3>Lost Items</h3>
                    <p>Items reported lost by you</p>
                  </article>

                  <article className="sf-user-stat-card found-stat">
                    <div className="sf-user-stat-top">
                      <span>◇</span>
                      <small>MY REPORTS</small>
                    </div>
                    <strong>{loading ? "…" : foundCount}</strong>
                    <h3>Found Items</h3>
                    <p>Items reported found by you</p>
                  </article>

                  <article className="sf-user-stat-card total-stat">
                    <div className="sf-user-stat-top">
                      <span>▤</span>
                      <small>YOUR ACTIVITY</small>
                    </div>
                    <strong>
                      {loading ? "…" : lostCount + foundCount}
                    </strong>
                    <h3>Total Reports</h3>
                    <p>Your submitted reports</p>
                  </article>

                  <article className="sf-user-stat-card match-stat">
                    <div className="sf-user-stat-top">
                      <span>✧</span>
                      <small>SMARTFIND AI</small>
                    </div>
                    <strong>AI</strong>
                    <h3>Smart Matches</h3>
                    <p>Explore possible matches</p>
                  </article>
                </div>
              </section>

              <section className="sf-user-bottom-grid">
                <div className="sf-user-panel">
                  <div className="sf-user-panel-heading">
                    <div>
                      <span className="sf-user-eyebrow">LATEST UPDATES</span>
                      <h2>Recent Reports</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => openSection("My Reports")}
                    >
                      View all →
                    </button>
                  </div>
                  {renderReports()}
                </div>

                <div className="sf-user-panel sf-user-quick-panel">
                  <span className="sf-user-eyebrow">GET STARTED</span>
                  <h2>Quick Actions</h2>
                  <p>Choose what you would like to do.</p>

                  <button
                    type="button"
                    className="sf-user-quick-action"
                    onClick={() => navigate("report-lost")}
                  >
                    <span>＋</span>
                    <div>
                      <strong>Report a lost item</strong>
                      <small>Tell us what you lost</small>
                    </div>
                    <b>→</b>
                  </button>

                  <button
                    type="button"
                    className="sf-user-quick-action"
                    onClick={() => navigate("report-found")}
                  >
                    <span>◇</span>
                    <div>
                      <strong>Report a found item</strong>
                      <small>Help someone find their item</small>
                    </div>
                    <b>→</b>
                  </button>

                  <button
                    type="button"
                    className="sf-user-quick-action"
                    onClick={() => navigate("matches")}
                  >
                    <span>✧</span>
                    <div>
                      <strong>Explore AI matches</strong>
                      <small>Find possible matches</small>
                    </div>
                    <b>→</b>
                  </button>
                </div>
              </section>
            </>
          )}

          {active === "My Reports" && (
          <section className="sf-user-page-panel sf-notifications-premium">
              <span className="sf-user-eyebrow">YOUR ACTIVITY</span>
              <h1>My Reports</h1>
              <p>Reports submitted from your account.</p>
              {renderReports()}
            </section>
          )}
          {active === "Edit Report" && editingReport && (
  <EditReport
    item={editingReport.item}
    itemType={editingReport.itemType}
    onBack={() => {
      setEditingReport(null);
      setActive("My Reports");
    }}
    onSaved={(updatedItem) => {
      const reportType = editingReport.reportType;

      setReports((previous) =>
        previous.map((report) =>
          report.id === updatedItem.id &&
          report.reportType === reportType
            ? { ...report, ...updatedItem }
            : report
        )
      );

      if (editingReport.itemType === "lost") {
        setLostReports((previous) =>
          previous.map((item) =>
            item.id === updatedItem.id
              ? { ...item, ...updatedItem }
              : item
          )
        );
      } else {
        setFoundReports((previous) =>
          previous.map((item) =>
            item.id === updatedItem.id
              ? { ...item, ...updatedItem }
              : item
          )
        );
      }

      setEditingReport(null);
      setActive("My Reports");
      setMessage("Report updated successfully!");
    }}
  />
)}

       {active === "Notifications" && (
  <section className="sf-user-page-panel sf-notifications-premium">
    <span className="sf-user-eyebrow">STAY INFORMED</span>
    <h1>Notifications</h1>
    <p>Updates about your reports and possible matches.</p>
    <div style={{
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "15px",
  padding: "18px",
  margin: "20px 0",
  borderRadius: "15px",
  border: "1px solid #e3c29b",
  background: "linear-gradient(135deg, #fff8f2, #f3e2e8)"
}}>
  <div>
    <strong style={{ color: "#713B55" }}>
      🔔 Notification Sound
    </strong>
    <p style={{ margin: "5px 0", fontSize: "13px", color: "#896D7C" }}>
      Get an alert sound when a new notification arrives.
    </p>
    <strong style={{ color: "#9b4558" }}>
      {notificationSoundOn ? "Sound is ON" : "Sound is OFF"}
    </strong>
  </div>

  <button
    type="button"
    onClick={() => setNotificationSoundOn(previous => !previous)}
    style={{
      background: notificationSoundOn ? "#8b4b60" : "#777",
      color: "#fff",
      border: "none",
      borderRadius: "20px",
      padding: "11px 20px",
      cursor: "pointer",
      fontWeight: "bold"
    }}
  >
    {notificationSoundOn ? "ON" : "OFF"}
  </button>
</div>

    {notificationLoading ? (
      <div className="sf-user-empty">Loading notifications...</div>
    ) : notifications.length === 0 ? (
      <div className="sf-user-empty">
        <span className="sf-user-empty-icon">🔔</span>
        <strong>No notifications yet</strong>
        <p>
          Your report updates and possible matches will
          appear here when a notification is received.
        </p>
      </div>
    ) : (
      <div className="sf-user-report-list">
        {notifications.map((item) => (
          <article
            key={item.id}
            className="sf-user-report-row"
            style={{
              background: item.is_read ? "#ffffff" : "#fff5f2",
              padding: "16px",
              borderRadius: "12px",
              marginBottom: "10px",
              border: "1px solid #eee5e1",
              alignItems: "flex-start",
            }}
          >
            <div className="sf-user-report-icon">♧</div>

            <div className="sf-user-report-details">
              <strong>{item.title || "SmartFind Update"}</strong>
              <span style={{ whiteSpace: "normal" }}>
                {item.message || "You have a new update."}
              </span>
              <small>
                {formatDate(item.created_at)}
              </small>
              {!item.is_read && (
                <button
                  type="button"
                  onClick={() => markNotificationRead(item.id)}
                  style={{
                    marginTop: "8px",
                    border: "0",
                    background: "transparent",
                    color: "#9b4558",
                    fontWeight: "800",
                    cursor: "pointer",
                  }}
                >
                  Mark as read
                </button>
              )}
            </div>

            {!item.is_read && (
              <span style={{ color: "#9b4558", fontWeight: "800" }}>
                ●
              </span>
            )}
          </article>
        ))}
      </div>
    )}
  </section>
)}
{active === "Lost List" && (
  <section className="sf-user-page-panel sf-notifications-premium">
    <span className="sf-user-eyebrow">YOUR LOST ITEMS</span>
    <h1>Lost Items List</h1>
    <p>Items you have reported as lost.</p>

    {loading ? (
      <div className="sf-user-empty">Loading lost items...</div>
    ) : lostReports.length === 0 ? (
      <div className="sf-user-empty">
        <strong>No lost items reported yet</strong>
        <p>Your lost item reports will appear here.</p>
      </div>
    ) : (
      <div className="sf-user-report-list">
        {lostReports.map((item) => (
          <article className="sf-user-report-row" key={item.id}>
            {item.image_url ? (
  <img
    src={item.image_url}
    alt={item.item_name || "Lost item"}
    style={{
      width: "100px",
      height: "90px",
      objectFit: "cover",
      borderRadius: "12px",
      flexShrink: 0,
    }}
  />
) : (
  <div className="sf-user-report-icon">⌕</div>
)}
            <div className="sf-user-report-details">
              <strong>{item.item_name || "Unnamed item"}</strong>
              <span>Lost Item · {item.category || "Other"}</span>
              <small>{item.location || "Location not provided"}</small>
              <div className="sf-report-actions">
  <button
    type="button"
    className="sf-report-edit-button"
    onClick={() => {
      setEditingReport({
        item: item,
        itemType: "lost",
        reportType: "Lost Item",
      });
      setActive("Edit Report");
    }}
  >
    Edit
  </button>

  <button
    type="button"
    className="sf-report-delete-button"
    onClick={() =>
      deleteReport({
        ...item,
        reportType: "Lost Item",
      })
    }
  >
    Delete
  </button>
</div>
            </div>
            <time>{formatDate(item.created_at)}</time>
          </article>
        ))}
      </div>
    )}
  </section>
)}
{active === "Found List" && (
  <section className="sf-user-page-panel sf-notifications-premium">

    <span className="sf-user-eyebrow">YOUR FOUND ITEMS</span>
    <h1>Found Items List</h1>
    <p>Items you have reported as found.</p>

    {loading ? (
      <div className="sf-user-empty">Loading found items...</div>
    ) : foundReports.length === 0 ? (
      <div className="sf-user-empty">
        <strong>No found items reported yet</strong>
        <p>Your found item reports will appear here.</p>
      </div>
    ) : (
      <div className="sf-user-report-list">
        {foundReports.map((item) => (
          <article className="sf-user-report-row" key={item.id}>
            {item.image_url ? (
  <img
    src={item.image_url}
    alt={item.item_name || "Found item"}
    style={{
      width: "100px",
      height: "90px",
      objectFit: "cover",
      borderRadius: "12px",
      flexShrink: 0,
    }}
  />
) : (
  <div className="sf-user-report-icon">◇</div>
)}
            <div className="sf-user-report-details">
              <strong>{item.item_name || "Unnamed item"}</strong>
              <span>Found Item · {item.category || "Other"}</span>
              <small>{item.location || "Location not provided"}</small>
              <div className="sf-report-actions">
  <button
    type="button"
    className="sf-report-edit-button"
    onClick={() => {
      setEditingReport({
        item: item,
        itemType: "found",
        reportType: "Found Item",
      });
      setActive("Edit Report");
    }}
  >
    Edit
  </button>

  <button
    type="button"
    className="sf-report-delete-button"
    onClick={() =>
      deleteReport({
        ...item,
        reportType: "Found Item",
      })
    }
  >
    Delete
  </button>
</div>
            </div>
            <time>{formatDate(item.created_at)}</time>
          </article>
        ))}
      </div>
    )}
  </section>
)}
          {active === "My Profile" && (
            <section className="sf-user-page-panel">
              <span className="sf-user-eyebrow">YOUR ACCOUNT</span>
              <h1>My Profile</h1>
              <div className="sf-user-profile">
                <div className="sf-user-profile-avatar">
                  {firstName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h2>{name}</h2>
                  <p>{user?.email || "Email unavailable"}</p>
                  <span>SmartFind Community Member</span>
                </div>
              </div>
              <p className="sf-user-profile-note">
                Profile editing can be connected after the dashboard is set up.
              </p>
            </section>
          )}{active === "Settings" && (
  <section className="sf-user-page-panel sf-settings-premium">
    <span className="sf-user-eyebrow">PERSONALIZE YOUR EXPERIENCE</span>
    <h1>Account Settings</h1>
    <div style={{
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "18px",
  padding: "24px",
  margin: "24px 0",
  borderRadius: "20px",
  border: "1px solid #d8b98e",
  background: "linear-gradient(120deg, #fffaf5 0%, #f5e9e5 55%, #f0e0e4 100%)",
  boxShadow: "0 8px 25px rgba(91, 43, 60, 0.10)"
}}>
  <div style={{
    display: "flex",
    alignItems: "center",
    gap: "16px"
  }}>
    <div style={{
      width: "52px",
      height: "52px",
      minWidth: "52px",
      borderRadius: "16px",
      background: "linear-gradient(135deg, #78384f, #a65e72)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      color: "#fff8ef",
      fontSize: "24px",
      boxShadow: "0 5px 12px rgba(120, 56, 79, 0.20)"
    }}>
      ♫
    </div>

    <div>
      <h3 style={{
        margin: "0 0 6px",
        color: "#f1d5aa",
        fontSize: "17px",
        fontWeight: "700"
      }}>
        Notification Sound
      </h3>

      <p style={{
        margin: "0 0 8px",
        color: "#f5e5d9",
        fontSize: "13px",
        lineHeight: "1.5"
      }}>
        Get an alert whenever a new notification arrives.
      </p>

      <span style={{
        color: "#dfb77c",
        fontSize: "12px",
        fontWeight: "700",
        letterSpacing: "0.5px"
      }}>
        {notificationSoundOn ? "SOUND ENABLED" : "SOUND DISABLED"}
      </span>
    </div>
  </div>

  <button
    type="button"
    onClick={() => setNotificationSoundOn(previous => !previous)}
    style={{
      background: notificationSoundOn
        ? "linear-gradient(135deg, #78384f, #a65e72)"
        : "#8b8588",
      color: "#fff",
      border: "1px solid #d8b98e",
      borderRadius: "30px",
      padding: "12px 22px",
      cursor: "pointer",
      fontWeight: "700",
      fontSize: "13px",
      minWidth: "85px",
      boxShadow: "0 4px 12px rgba(91, 43, 60, 0.15)"
    }}
  >
    {notificationSoundOn ? "ON" : "OFF"}
  </button>
</div>
    <p style={{ color: "#88717D", marginBottom: "25px" }}>
      Manage your profile, contact details and account security.
    </p>

    <div style={{
      background: "linear-gradient(135deg, #FFF8FB, #F4E5ED)",
      border: "1px solid #E8CEDA",
      borderRadius: "20px",
      padding: "25px",
      marginBottom: "22px"
    }}>
      <div style={{
        display: "flex",
        alignItems: "center",
        gap: "15px"
      }}>
        <div style={{
          width: "55px",
          height: "55px",
          borderRadius: "16px",
          background: "#873B5B",
          color: "white",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "25px"
        }}>
          ♡
        </div>

        <div>
          <h2 style={{ margin: 0, color: "#633047" }}>
            Welcome, {name || "User"}
          </h2>
          <p style={{ margin: "5px 0 0", color: "#896D7C" }}>
            Your SmartFind account
          </p>
        </div>
      </div>
    </div>

    <div style={{
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
      gap: "18px"
    }}>

      {/* ACCOUNT INFORMATION */}
      <div style={{
        background: "#FFFFFF",
        border: "1px solid #EBDCE4",
        borderRadius: "18px",
        padding: "22px",
        boxShadow: "0 5px 18px rgba(105, 55, 78, 0.06)"
      }}>
        <div style={{ fontSize: "25px" }}>👤</div>
        <h3 style={{ color: "#713B55" }}>Account Information</h3>
        <p style={{ color: "#8B7882", fontSize: "13px" }}>
          Your registered account details.
        </p>

        <div style={{
          background: "#FFF7FA",
          padding: "13px",
          borderRadius: "11px",
          marginTop: "14px"
        }}>
          <small style={{ color: "#987D8B" }}>FULL NAME</small>
          <p style={{ margin: "5px 0", fontWeight: "600", color: "#633047" }}>
            {name || "Not available"}
          </p>
        </div>

        <div style={{
          background: "#FFF7FA",
          padding: "13px",
          borderRadius: "11px",
          marginTop: "10px"
        }}>
          <small style={{ color: "#987D8B" }}>EMAIL ADDRESS</small>
          <p style={{
            margin: "5px 0",
            fontWeight: "600",
            color: "#633047",
            overflowWrap: "anywhere"
          }}>
            {user?.email || "Not available"}
          </p>
        </div>
      </div>

      {/* CONTACT INFORMATION */}
      <div style={{
        background: "#FFFFFF",
        border: "1px solid #EBDCE4",
        borderRadius: "18px",
        padding: "22px",
        boxShadow: "0 5px 18px rgba(105, 55, 78, 0.06)"
      }}>
        <div style={{ fontSize: "25px" }}>📱</div>
        <h3 style={{ color: "#713B55" }}>Contact Information</h3>
        <p style={{ color: "#8B7882", fontSize: "13px" }}>
          Keep your contact number updated so people can reach you.
        </p>

        <button
          type="button"
          className="browse-refresh"
          style={{ marginTop: "15px" }}
          onClick={async () => {
            const { data: authData } = await supabase.auth.getUser();
            const currentUser = authData?.user;

            if (!currentUser) {
              alert("Please log in again.");
              return;
            }

            const { data: profile, error: readError } = await supabase
              .from("profiles")
              .select("phone")
              .eq("id", currentUser.id)
              .maybeSingle();

            if (readError) {
              alert("Unable to load contact number: " + readError.message);
              return;
            }

            const newPhone = window.prompt(
              "Enter your contact number:",
              profile?.phone || ""
            );

            if (newPhone === null) return;

            const cleanPhone = newPhone.trim();

            if (!/^\+?[0-9]{10,15}$/.test(cleanPhone)) {
              alert("Enter a valid phone number with 10–15 digits.");
              return;
            }

            const { error } = await supabase
              .from("profiles")
              .upsert(
                { id: currentUser.id, phone: cleanPhone },
                { onConflict: "id" }
              );

            if (error) {
              alert("Unable to update number: " + error.message);
            } else {
              alert("Contact number updated successfully!");
            }
          }}
        >
          ✎ Update Phone Number
        </button>
      </div>

      {/* SECURITY */}
      <div style={{
        background: "#FFFFFF",
        border: "1px solid #EBDCE4",
        borderRadius: "18px",
        padding: "22px",
        boxShadow: "0 5px 18px rgba(105, 55, 78, 0.06)"
      }}>
        <div style={{ fontSize: "25px" }}>🔐</div>
        <h3 style={{ color: "#713B55" }}>Security & Password</h3>
        <p style={{ color: "#8B7882", fontSize: "13px" }}>
          Protect your SmartFind account with a secure password.
        </p>

        <button
          type="button"
          className="browse-refresh"
          style={{ marginTop: "15px" }}
          onClick={async () => {
            const newPassword = window.prompt(
              "Enter your new password (minimum 6 characters):"
            );

            if (!newPassword) return;

            if (newPassword.length < 6) {
              alert("Password must contain at least 6 characters.");
              return;
            }

            const confirmPassword = window.prompt(
              "Confirm your new password:"
            );

            if (newPassword !== confirmPassword) {
              alert("Passwords do not match.");
              return;
            }

            const { error } = await supabase.auth.updateUser({
              password: newPassword
            });

            if (error) {
              alert("Password update failed: " + error.message);
            } else {
              alert("Password changed successfully!");
            }
          }}
        >
          🔑 Change Password
        </button>
      </div>

      {/* ABOUT SMARTFIND */}
      <div style={{
        background: "#FFFFFF",
        border: "1px solid #EBDCE4",
        borderRadius: "18px",
        padding: "22px",
        boxShadow: "0 5px 18px rgba(105, 55, 78, 0.06)"
      }}>
        <div style={{ fontSize: "25px" }}>✨</div>
        <h3 style={{ color: "#713B55" }}>About SmartFind</h3>
        <p style={{ color: "#8B7882", fontSize: "13px" }}>
          Your digital lost and found companion.
        </p>

        <div style={{
          background: "#FFF7FA",
          borderRadius: "11px",
          padding: "14px",
          marginTop: "15px"
        }}>
          <p style={{ margin: "0 0 8px", color: "#713B55", fontWeight: "600" }}>
            SMARTFIND PORTAL
          </p>
          <p style={{ margin: 0, color: "#8B7882", fontSize: "13px" }}>
            Version 1.0
          </p>
          <p style={{ margin: "8px 0 0", color: "#8B7882", fontSize: "13px" }}>
            Helping lost belongings find their way home.
          </p>
        </div>
      </div>

    </div>

    <div style={{
      marginTop: "22px",
      padding: "17px",
      background: "#FFF8FB",
      border: "1px solid #EBDCE4",
      borderRadius: "15px",
      textAlign: "center",
      color: "#896D7C",
      fontSize: "13px"
    }}>
      ♡ Your SmartFind account, your preferences, your control.
    </div>

  </section>
)}
        
  

        </div>


        <footer className="sf-user-footer">
          <strong>✦ SMARTFIND</strong>
          <span>Helping lost things find their way home.</span>
        </footer>
      </main>
    </div>
  );
}