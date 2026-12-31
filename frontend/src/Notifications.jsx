import { useEffect, useState } from "react";
import { supabase } from "./lib/supabaseClient";
import "./Notifications.css";

function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadNotifications();
  }, []);

  async function loadNotifications() {
    setLoading(true);
    setError("");

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      setError("Please log in to view your notifications.");
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Notification error:", error);
      setError(error.message);
    } else {
      setNotifications(data || []);
    }

    setLoading(false);
  }

  async function markAsRead(notification) {
    if (notification.is_read === true) return;

    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", notification.id);

    if (error) {
      console.error("Unable to mark notification as read:", error);
      setError(error.message);
      return;
    }

    setNotifications((previous) =>
      previous.map((item) =>
        item.id === notification.id
          ? { ...item, is_read: true }
          : item
      )
    );
  }

  async function markAllAsRead() {
    const unreadIds = notifications
      .filter((item) => item.is_read !== true)
      .map((item) => item.id);

    if (unreadIds.length === 0) return;

    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .in("id", unreadIds);

    if (error) {
      setError(error.message);
      return;
    }

    setNotifications((previous) =>
      previous.map((item) => ({ ...item, is_read: true }))
    );
  }

  const unreadCount = notifications.filter(
    (item) => item.is_read !== true
  ).length;

  if (loading) {
    return (
      <div className="sf-notifications">
        <p className="sf-notification-loading">
          Loading notifications...
        </p>
      </div>
    );
  }

  return (
    <section className="sf-notifications">
      <div className="sf-notification-header">
        <div>
          <span className="sf-notification-eyebrow">
            SMARTFIND UPDATES
          </span>
          <h1>Notifications</h1>
          <p>Stay updated about your lost and found reports.</p>
        </div>

        {unreadCount > 0 && (
          <button
            className="sf-mark-all-btn"
            onClick={markAllAsRead}
          >
            Mark all as read
          </button>
        )}
      </div>

      <div className="sf-notification-summary">
        <div>
          <strong>{notifications.length}</strong>
          <span>Total notifications</span>
        </div>

        <div>
          <strong>{unreadCount}</strong>
          <span>Unread notifications</span>
        </div>
      </div>

      {error && (
        <div className="sf-notification-error">
          {error}
        </div>
      )}

      {notifications.length === 0 ? (
        <div className="sf-notification-empty">
          <div className="sf-notification-empty-icon">🔔</div>
          <h2>No notifications yet</h2>
          <p>
            Updates about your reports and claims will appear here.
          </p>
        </div>
      ) : (
        <div className="sf-notification-list">
          {notifications.map((notification) => (
            <article
              key={notification.id}
              className={`sf-notification-card ${
                notification.is_read !== true ? "unread" : ""
              }`}
            >
              <div className="sf-notification-icon">🔔</div>

              <div className="sf-notification-content">
                <div className="sf-notification-title-row">
                  <h3>
                    {notification.title || "SmartFind Update"}
                  </h3>

                  {notification.is_read !== true && (
                    <span className="sf-unread-label">
                      New
                    </span>
                  )}
                </div>

                <p>
                  {notification.message ||
                    notification.content ||
                    "You have a new notification."}
                </p>

                <small>
                  {notification.created_at
                    ? new Date(
                        notification.created_at
                      ).toLocaleString()
                    : ""}
                </small>

                {notification.is_read !== true && (
                  <button
                    className="sf-read-btn"
                    onClick={() => markAsRead(notification)}
                  >
                    Mark as read
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default Notifications;