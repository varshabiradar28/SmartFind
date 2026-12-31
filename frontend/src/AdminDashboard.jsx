import { useEffect, useState } from "react";
import { supabase } from "./lib/supabaseClient";
import "./AdminDashboard.css";
import AdminClaims from "./AdminClaims.jsx";

const ADMIN_EMAIL = "project123@gmail.com";

const sections = {
  Users: "profiles",
  "Lost Items": "lost_items",
  "Found Items": "found_items",
  "AI Matches": "matches",
};

const hiddenFields = ["password", "token", "secret", "hash"];

const navigation = [
  { name: "Overview", icon: "▦" },
  { name: "Users", icon: "♙" },
  { name: "Lost Items", icon: "⌕" },
  { name: "Found Items", icon: "◇" },
  { name: "AI Matches", icon: "✧" },
  { name: "Claims Management", icon: "📋" },
  { name: "Report Approvals", icon: "✓" },
  { name: "Notifications", icon: "♧" },
  { name: "Contact Messages", icon: "✉" },
  { name: "Analytics", icon: "▥" },
  { name: "Activity Logs", icon: "◷" },
  { name: "Settings", icon: "⚙" },
];

const initialStats = {
  users: 0,
  lost: 0,
  found: 0,
  matches: 0,
};

const initialSettings = {
  portal_name: "SmartFind",
  contact_email: ADMIN_EMAIL,
  registrations_enabled: true,
  reports_require_approval: true,
  email_notifications_enabled: true,
  maintenance_mode: false,
};

function formatValue(value) {
  if (value === null || value === undefined) return "-";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function isHiddenField(key) {
  return hiddenFields.some((field) => key.toLowerCase().includes(field));
}

function formatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString();
}

function getNotificationColor(type) {
  const value = String(type || "info").toLowerCase();
  if (value === "success") return "#22c55e";
  if (value === "warning") return "#f59e0b";
  if (value === "error") return "#ef4444";
  return "#38bdf8";
}

export default function AdminDashboard({ onLogout }) {
  const [adminVerified, setAdminVerified] = useState(false);
  const [accessError, setAccessError] = useState("");
  const [showClaims, setShowClaims] = useState(false);

  const [stats, setStats] = useState(initialStats);
  const [loading, setLoading] = useState(true);
  const [statsError, setStatsError] = useState("");

  const [section, setSection] = useState("Overview");
  const [records, setRecords] = useState([]);
  const [sectionLoading, setSectionLoading] = useState(false);
  const [sectionError, setSectionError] = useState("");
  const [search, setSearch] = useState("");

  const [activityLogs, setActivityLogs] = useState([]);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityError, setActivityError] = useState("");

  const [portalSettings, setPortalSettings] = useState(initialSettings);
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsError, setSettingsError] = useState("");
  const [settingsMessage, setSettingsMessage] = useState("");

  // Notification states
  const [notifications, setNotifications] = useState([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationsError, setNotificationsError] = useState("");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [toastNotification, setToastNotification] = useState(null);
  const [notificationActionLoading, setNotificationActionLoading] =
    useState(false);

  // Report approval states
  const [approvalReports, setApprovalReports] = useState([]);
  const [approvalLoading, setApprovalLoading] = useState(false);
  const [approvalError, setApprovalError] = useState("");
  const [approvalActionId, setApprovalActionId] = useState(null);
// Contact messages states
const [contactMessages, setContactMessages] = useState([]);
const [contactMessagesLoading, setContactMessagesLoading] = useState(false);
const [contactMessagesError, setContactMessagesError] = useState("");
  const unreadCount = notifications.filter(
    (notification) => !notification.is_read
  ).length;

  const pendingApprovalCount = approvalReports.filter(
    (report) => String(report.status || "pending").toLowerCase() === "pending"
  ).length;
  async function editContactMessage(item) {
  const subject = window.prompt("Edit subject:", item.subject || "");
  if (subject === null) return;

  const name = window.prompt("Edit name:", item.name || "");
  if (name === null) return;

  const phone = window.prompt("Edit phone:", item.phone || "");
  if (phone === null) return;

  const messageColumn = item.message !== undefined ? "message" : "text";

  const message = window.prompt(
    "Edit message:",
    item.message || item.text || ""
  );

  if (message === null) return;

  if (!name.trim() || !message.trim()) {
    window.alert("Name and message cannot be empty.");
    return;
  }

  try {
    const updates = {
      subject: subject.trim(),
      name: name.trim(),
      phone: phone.trim(),
      [messageColumn]: message.trim(),
    };

    const { data, error } = await supabase
      .from("contact_messages")
      .update(updates)
      .eq("id", item.id)
      .select("id");

    if (error) throw error;

    if (!data || data.length === 0) {
      throw new Error("No message was updated. Check administrator permissions.");
    }

    window.alert("Message updated successfully!");
    await loadContactMessages();
  } catch (error) {
    window.alert("Edit failed: " + error.message);
  }
}

async function deleteContactMessage(item) {
  const confirmed = window.confirm(
    "Are you sure you want to delete this contact message?"
  );

  if (!confirmed) return;

  try {
    const { data, error } = await supabase
      .from("contact_messages")
      .delete()
      .eq("id", item.id)
      .select("id");

    if (error) throw error;

    if (!data || data.length === 0) {
      throw new Error("No message was deleted. Check administrator permissions.");
    }

    setContactMessages((previous) =>
      previous.filter((message) => message.id !== item.id)
    );

    window.alert("Message deleted successfully!");
  } catch (error) {
    window.alert("Delete failed: " + error.message);
  }
}
  // Load contact messages
async function loadContactMessages() { 
  async function editContactMessage(item) {
  const subject = window.prompt("Edit subject:", item.subject || "");
  if (subject === null) return;

  const name = window.prompt("Edit name:", item.name || "");
  if (name === null) return;

  const phone = window.prompt("Edit phone:", item.phone || "");
  if (phone === null) return;

  const messageColumn =
    item.message !== undefined ? "message" : "text";

  const message = window.prompt(
    "Edit message:",
    item.message || item.text || ""
  );
  if (message === null) return;

  if (!name.trim() || !message.trim()) {
    window.alert("Name and message cannot be empty.");
    return;
  }

  try {
    const updates = {
      subject: subject.trim(),
      name: name.trim(),
      phone: phone.trim(),
      [messageColumn]: message.trim(),
    };

    const { data, error } = await supabase
      .from("contact_messages")
      .update(updates)
      .eq("id", item.id)
      .select("id");

    if (error) throw error;

    if (!data || data.length === 0) {
      throw new Error("Message was not updated. Check administrator permissions.");
    }

    window.alert("Contact message updated successfully!");
    await loadContactMessages();
  } catch (error) {
    window.alert("Unable to edit message: " + error.message);
  }
}

async function deleteContactMessage(item) {
  const confirmed = window.confirm(
    "Are you sure you want to delete this contact message?"
  );

  if (!confirmed) return;

  try {
    const { data, error } = await supabase
      .from("contact_messages")
      .delete()
      .eq("id", item.id)
      .select("id");

    if (error) throw error;

    if (!data || data.length === 0) {
      throw new Error("Message was not deleted. Check administrator permissions.");
    }

    window.alert("Contact message deleted successfully!");

    setContactMessages((previous) =>
      previous.filter((message) => message.id !== item.id)
    );
  } catch (error) {
    window.alert("Unable to delete message: " + error.message);
  }
}
  setContactMessagesLoading(true);
  setContactMessagesError("");

  try {
    const { data, error } = await supabase
      .from("contact_messages")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    setContactMessages(data || []);
  } catch (error) {
    setContactMessagesError(error.message || "Unable to load messages.");
  } finally {
    setContactMessagesLoading(false);
  }
}

  // Verify administrator
  useEffect(() => {
    let active = true;

    async function verifyAdmin() {
      try {
        const { data, error } = await supabase.auth.getUser();

        if (error || !data.user) {
          if (active) {
            setAccessError(
              "Please log in with your authorised administrator account."
            );
          }
          return;
        }

        if (data.user.email?.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
          if (active) {
            setAccessError(
              "Access denied. This account is not authorised for administration."
            );
          }
          await supabase.auth.signOut();
          return;
        }

        if (active) setAdminVerified(true);
      } catch (error) {
        if (active) {
          setAccessError(error.message || "Unable to verify administrator access.");
        }
      }
    }

    verifyAdmin();

    return () => {
      active = false;
    };
  }, []);

  // Load dashboard data
  useEffect(() => {
    if (adminVerified) {
      loadStats();
      recordAdminLogin();
    }
  }, [adminVerified]);

  // Live notifications
  useEffect(() => {
    if (!adminVerified) return;

    loadNotifications();

    const channel = supabase
      .channel("smartfind-admin-notifications")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications" },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const newNotification = payload.new;

            setNotifications((previous) => {
              if (previous.some((item) => item.id === newNotification.id)) {
                return previous;
              }
              return [newNotification, ...previous];
            });

            setToastNotification(newNotification);

            if (soundEnabled) playNotificationSound();
          }

          if (payload.eventType === "UPDATE") {
            setNotifications((previous) =>
              previous.map((item) =>
                item.id === payload.new.id ? payload.new : item
              )
            );
          }

          if (payload.eventType === "DELETE") {
            setNotifications((previous) =>
              previous.filter((item) => item.id !== payload.old.id)
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [adminVerified, soundEnabled]);

  // Close notification popup
  useEffect(() => {
    if (!toastNotification) return;

    const timer = setTimeout(() => setToastNotification(null), 6000);
    return () => clearTimeout(timer);
  }, [toastNotification]);

  function playNotificationSound() {
    try {
      const AudioContextClass =
        window.AudioContext || window.webkitAudioContext;

      if (!AudioContextClass) return;

      const audioContext = new AudioContextClass();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();

      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(880, audioContext.currentTime);
      gain.gain.setValueAtTime(0.15, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        audioContext.currentTime + 0.35
      );

      oscillator.start();
      oscillator.stop(audioContext.currentTime + 0.35);
      oscillator.onended = () => audioContext.close();
    } catch (error) {
      console.log("Notification sound unavailable:", error);
    }
  }

  async function loadNotifications() {
    setNotificationsLoading(true);
    setNotificationsError("");

    try {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);

      if (error) throw error;
      setNotifications(data || []);
    } catch (error) {
      console.error("Notification loading error:", error);
      setNotificationsError(error.message || "Unable to load notifications.");
    } finally {
      setNotificationsLoading(false);
    }
  }

  async function markNotificationRead(notificationId) {
    try {
      const { error } = await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("id", notificationId);

      if (error) throw error;

      setNotifications((previous) =>
        previous.map((item) =>
          item.id === notificationId ? { ...item, is_read: true } : item
        )
      );
    } catch (error) {
      setNotificationsError(error.message);
    }
  }

  async function markAllNotificationsRead() {
    setNotificationActionLoading(true);
    setNotificationsError("");

    try {
      const { error } = await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("is_read", false);

      if (error) throw error;

      setNotifications((previous) =>
        previous.map((item) => ({ ...item, is_read: true }))
      );
    } catch (error) {
      setNotificationsError(error.message);
    } finally {
      setNotificationActionLoading(false);
    }
  }

  async function deleteNotification(notificationId) {
    if (
      !window.confirm("Are you sure you want to delete this notification?")
    ) {
      return;
    }

    try {
      const { error } = await supabase
        .from("notifications")
        .delete()
        .eq("id", notificationId);

      if (error) throw error;

      setNotifications((previous) =>
        previous.filter((item) => item.id !== notificationId)
      );
    } catch (error) {
      setNotificationsError(error.message);
    }
  }

  async function openToastNotification() {
    const notification = toastNotification;
    setToastNotification(null);
    setSection("Notifications");
    setSearch("");

    if (notification?.id && !notification.is_read) {
      await markNotificationRead(notification.id);
    }
  }

  async function loadStats() {
    setLoading(true);
    setStatsError("");

    const tables = [
      { key: "users", table: "profiles" },
      { key: "lost", table: "lost_items" },
      { key: "found", table: "found_items" },
      { key: "matches", table: "matches" },
    ];

    try {
      const results = await Promise.all(
        tables.map(async ({ key, table }) => {
          const { count, error } = await supabase
            .from(table)
            .select("*", { count: "exact", head: true });

          if (error) throw new Error(`${table}: ${error.message}`);
          return { key, count: count || 0 };
        })
      );

      const updatedStats = { ...initialStats };
      results.forEach(({ key, count }) => {
        updatedStats[key] = count;
      });

      setStats(updatedStats);
    } catch (error) {
      console.error("Statistics error:", error);
      setStatsError(error.message || "Unable to load dashboard statistics.");
    } finally {
      setLoading(false);
    }
  }

  async function recordAdminLogin() {
    try {
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user) return;

      const user = data.user;

      const { error: insertError } = await supabase
        .from("activity_logs")
        .insert({
          user_id: user.id,
          user_email: user.email,
          user_role: "admin",
          action: "Admin Login",
          description: "Administrator logged into SmartFind.",
        });

      if (insertError) {
        console.error("Activity log insert error:", insertError);
      }

      await loadActivityLogs();
    } catch (error) {
      console.error("Unable to record admin login:", error);
    }
  }

  async function loadActivityLogs() {
    setActivityLoading(true);
    setActivityError("");

    try {
      const { data, error } = await supabase
        .from("activity_logs")
        .select("id, user_email, user_role, action, description, created_at")
        .order("created_at", { ascending: false })
        .limit(100);

      if (error) throw error;
      setActivityLogs(data || []);
    } catch (error) {
      console.error("Activity logs loading error:", error);
      setActivityError(error.message || "Unable to load activity logs.");
    } finally {
      setActivityLoading(false);
    }
  }

  async function loadPortalSettings() {
    setSettingsLoading(true);
    setSettingsError("");
    setSettingsMessage("");

    try {
      const { data, error } = await supabase
        .from("portal_settings")
        .select("*")
        .eq("id", 1)
        .single();

      if (error) throw error;

      setPortalSettings({
        portal_name: data.portal_name ?? "SmartFind",
        contact_email: data.contact_email ?? ADMIN_EMAIL,
        registrations_enabled: data.registrations_enabled,
        reports_require_approval: data.reports_require_approval,
        email_notifications_enabled: data.email_notifications_enabled,
        maintenance_mode: data.maintenance_mode,
      });
    } catch (error) {
      console.error("Settings loading error:", error);
      setSettingsError(error.message || "Unable to load portal settings.");
    } finally {
      setSettingsLoading(false);
    }
  }

  async function savePortalSettings() {
    setSettingsSaving(true);
    setSettingsError("");
    setSettingsMessage("");

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError || !userData.user) {
        throw new Error("Administrator login is required.");
      }

      if (!portalSettings.portal_name.trim()) {
        throw new Error("Please enter a portal name.");
      }

      const email = portalSettings.contact_email.trim();

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error("Please enter a valid contact email.");
      }

      const { error } = await supabase.from("portal_settings").upsert(
        {
          id: 1,
          portal_name: portalSettings.portal_name.trim(),
          contact_email: email,
          registrations_enabled: portalSettings.registrations_enabled,
          reports_require_approval: portalSettings.reports_require_approval,
          email_notifications_enabled:
            portalSettings.email_notifications_enabled,
          maintenance_mode: portalSettings.maintenance_mode,
          updated_at: new Date().toISOString(),
          updated_by: userData.user.id,
        },
        { onConflict: "id" }
      );

      if (error) throw error;

      setSettingsMessage("Portal settings saved successfully!");

      const { error: logError } = await supabase.from("activity_logs").insert({
        user_id: userData.user.id,
        user_email: userData.user.email,
        user_role: "admin",
        action: "Portal Settings Updated",
        description: "Administrator updated SmartFind portal settings.",
      });

      if (logError) console.error("Settings activity log error:", logError);
    } catch (error) {
      console.error("Settings saving error:", error);
      setSettingsError(error.message || "Unable to save portal settings.");
    } finally {
      setSettingsSaving(false);
    }
  }

  // Load lost and found reports for approval
  async function loadApprovalReports() {
    setApprovalLoading(true);
    setApprovalError("");

    try {
      const [lostResult, foundResult] = await Promise.all([
        supabase
          .from("lost_items")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("found_items")
          .select("*")
          .order("created_at", { ascending: false }),
      ]);

      if (lostResult.error) throw lostResult.error;
      if (foundResult.error) throw foundResult.error;

      const lostReports = (lostResult.data || []).map((report) => ({
        ...report,
        report_table: "lost_items",
        report_type: "Lost Item",
      }));

      const foundReports = (foundResult.data || []).map((report) => ({
        ...report,
        report_table: "found_items",
        report_type: "Found Item",
      }));

      setApprovalReports([...lostReports, ...foundReports]);
    } catch (error) {
      console.error("Approval loading error:", error);
      setApprovalError(error.message || "Unable to load reports.");
    } finally {
      setApprovalLoading(false);
    }
  }

  // Approve or reject a report
  async function updateReportApproval(report, newStatus) {
  if (!["approved", "rejected"].includes(newStatus)) return;

  const actionId = `${report.report_table}-${report.id}`;
  setApprovalActionId(actionId);
  setApprovalError("");

  try {
    const { data, error } = await supabase
      .from(report.report_table)
      .update({ status: newStatus })
      .eq("id", report.id)
      .select("id, status");

    if (error) throw error;

    if (!data || data.length === 0) {
      throw new Error("Report was not updated. Check administrator permissions.");
    }

    setApprovalReports((previous) =>
      previous.map((item) =>
        item.report_table === report.report_table &&
        item.id === report.id
          ? { ...item, status: newStatus }
          : item
      )
    );

    // Send notification to the report owner
    if (report.user_id) {
      const title =
        newStatus === "approved"
          ? "Report Approved"
          : "Report Rejected";

      const message =
        newStatus === "approved"
          ? `Your ${report.report_type} report has been approved by the administrator.`
          : `Your ${report.report_type} report has been rejected by the administrator.`;

      const { error: notificationError } = await supabase
        .from("notifications")
        .insert({
          user_id: report.user_id,
          title,
          message,
          is_read: false,
        });

      if (notificationError) {
        console.error("Notification insert error:", notificationError);
        setApprovalError(
          "Report status updated, but notification could not be sent: " +
            notificationError.message
        );
      }
    } else {
      setApprovalError(
        "Report status updated, but its user ID is missing. Notification was not sent."
      );
    }

    await supabase.from("activity_logs").insert({
      user_email: ADMIN_EMAIL,
      user_role: "admin",
      action: `Report ${newStatus}`,
      description: `${report.report_type} report ${report.id} was ${newStatus}.`,
    });
  } catch (error) {
    console.error("Report approval error:", error);
    setApprovalError(error.message || "Unable to update report.");
  } finally {
    setApprovalActionId(null);
  }
}
  async function loadSection(selectedSection) {
    setSection(selectedSection);
    setSearch("");
    setRecords([]);
    setSectionError("");

    if (selectedSection === "Notifications") {
      await loadNotifications();
      return;
    }
    if (selectedSection === "Contact Messages") {
  await loadContactMessages();
  return;
}

    if (selectedSection === "Report Approvals") {
      await loadApprovalReports();
      return;
    }

    if (selectedSection === "Activity Logs") {
      await loadActivityLogs();
      return;
    }

    if (selectedSection === "Settings") {
      await loadPortalSettings();
      return;
    }

    const table = sections[selectedSection];

    if (!table) {
      setSectionLoading(false);
      return;
    }

    setSectionLoading(true);

    try {
     let data;
let error;

if (selectedSection === "Users") {
  const result = await supabase.rpc("admin_list_auth_users");

  data = result.data;
  error = result.error;
} else {
  const result = await supabase
    .from(table)
    .select("*")
    .limit(50);

  data = result.data;
  error = result.error;
}

if (error) throw error;

setRecords(data || []);
    } catch (error) {
      console.error("Dashboard loading error:", error);
      setSectionError(error.message || "Unable to load database records.");
    } finally {
      setSectionLoading(false);
    }
  }
  async function handleEditRecord(record) {
  const table =
    section === "Lost Items" ? "lost_items" : "found_items";

  const newName = window.prompt(
    "Enter the item name:",
    record.item_name || ""
  );

  if (newName === null) return;

  if (!newName.trim()) {
    window.alert("Item name cannot be empty.");
    return;
  }

  try {
    const { error } = await supabase
      .from(table)
      .update({ item_name: newName.trim() })
      .eq("id", record.id);

    if (error) throw error;

    window.alert("Item updated successfully!");

    await loadSection(section);
  } catch (error) {
    window.alert("Unable to update item: " + error.message);
  }
}

async function handleDeleteRecord(record) {
  const table =
    section === "Lost Items" ? "lost_items" : "found_items";

  const confirmed = window.confirm(
    `Are you sure you want to delete "${record.item_name || "this item"}"?`
  );

  if (!confirmed) return;

  try {
    const { error } = await supabase
      .from(table)
      .delete()
      .eq("id", record.id);

    if (error) throw error;

    window.alert("Item deleted successfully!");

    await loadSection(section);
    await loadStats();
  } catch (error) {
    window.alert("Unable to delete item: " + error.message);
  }
}

  function openOverview() {
    setSection("Overview");
    setRecords([]);
    setSearch("");
    setSectionError("");
  }

  function updateSetting(key, value) {
    setPortalSettings((previous) => ({
      ...previous,
      [key]: value,
    }));
    setSettingsMessage("");
    setSettingsError("");
  }

  const filteredRecords = records.filter((record) =>
    Object.entries(record).some(([key, value]) => {
      if (isHiddenField(key)) return false;
      return formatValue(value).toLowerCase().includes(search.toLowerCase());
    })
  );

 const columns =
  section === "Users"
    ? ["user_id", "email", "created_at", "last_sign_in_at"]
    : [
        ...new Set(records.flatMap((record) => Object.keys(record))),
      ]
        .filter((key) => !isHiddenField(key))
        .slice(0, 7);

  const statCards = [
    {
      title: "REGISTERED USERS",
      value: stats.users,
      description: "Total user profiles",
      icon: "♙",
      color: "blue",
    },
    {
      title: "LOST ITEMS",
      value: stats.lost,
      description: "Total lost reports",
      icon: "⌕",
      color: "gold",
    },
    {
      title: "FOUND ITEMS",
      value: stats.found,
      description: "Total found reports",
      icon: "◇",
      color: "green",
    },
    {
      title: "AI MATCHES",
      value: stats.matches,
      description: "Possible item matches",
      icon: "✧",
      color: "purple",
    },
  ];

  if (!adminVerified) {
    return (
      <div className="admin-access-screen">
        <div className="admin-access-card">
          <div className="admin-access-icon">✦</div>
          <p className="admin-access-label">SMARTFIND SECURITY</p>
          <h2>Administrator Access</h2>
          <p>{accessError || "Verifying administrator credentials..."}</p>
          {!accessError && <div className="admin-access-loader" />}
          {accessError && (
            <button className="admin-access-back" onClick={onLogout}>
              Return to Login
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-brand-icon">✦</div>
          <div>
            <h2>SmartFind</h2>
            <small>ADMINISTRATION</small>
          </div>
        </div>

        <div className="admin-sidebar-label">WORKSPACE</div>

        <nav className="admin-navigation">
          {navigation.map((item) => (
            <button
              key={item.name}
              className={`admin-nav-item ${
                section === item.name ? "active" : ""
              }`}
              onClick={() =>
                item.name === "Overview"
                  ? openOverview()
                  : loadSection(item.name)
              }
            >
              <span className="admin-nav-icon">{item.icon}</span>
              <span>{item.name}</span>

              {item.name === "Notifications" && unreadCount > 0 && (
                <span className="admin-notification-count">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}

              {item.name === "Report Approvals" &&
                pendingApprovalCount > 0 && (
                  <span className="admin-notification-count">
                    {pendingApprovalCount > 99 ? "99+" : pendingApprovalCount}
                  </span>
                )}

              {section === item.name && <span className="admin-active-dot" />}
            </button>
          ))}
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-sidebar-status">
            <span className="admin-status-dot" />
            Administration Portal
          </div>

          <div className="admin-profile">
            <div className="admin-avatar">A</div>
            <div className="admin-profile-details">
              <strong>Administrator</strong>
              <small>{ADMIN_EMAIL}</small>
            </div>
          </div>

          <button className="admin-logout" onClick={onLogout}>
            <span>↪</span> Logout
          </button>
       </div>
</aside>


      

      <main
        className={`admin-main ${
          {
            Overview: "theme-overview",
            Users: "theme-users",
            "Lost Items": "theme-lost",
            "Found Items": "theme-found",
            "AI Matches": "theme-matches",
            "Report Approvals": "theme-approvals",
            Notifications: "theme-notifications",
            Analytics: "theme-analytics",
            "Activity Logs": "theme-activity",
            Settings: "theme-settings",
          }[section] || "theme-overview"
        }`}
      >
        <header className="admin-topbar">
          <div className="admin-breadcrumb">
            <span>SMARTFIND</span>
            <span className="admin-breadcrumb-divider">/</span>
            <strong>ADMIN PANEL</strong>
            <h2>{section}</h2>
          </div>

          <div className="admin-top-right">
            <div className="admin-live-indicator">
              <span /> SYSTEM ACTIVE
            </div>
            <div className="admin-top-avatar">A</div>
          </div>
        </header>

        {toastNotification && (
  <button
    type="button"
    className="admin-notification-toast"
    onClick={openToastNotification}
    style={{
      background: "#dcfce7",
      color: "#14532d",
      border: "2px solid #16a34a",
      boxShadow: "0 4px 18px rgba(0,0,0,0.2)",
    }}
  >
    <span className="admin-toast-icon" style={{ color: "#166534" }}>
      ✓
    </span>
    <span className="admin-toast-content">
      <strong style={{ color: "#14532d" }}>
        {toastNotification.title || "New Notification"}
      </strong>
      <small style={{ color: "#166534" }}>
        {toastNotification.message || "You have a new update."}
      </small>
      <small className="admin-toast-hint" style={{ color: "#166534" }}>
        Click to view notification
      </small>
    </span>
    <span
      className="admin-toast-close"
      style={{ color: "#14532d" }}
      onClick={(event) => {
        event.stopPropagation();
        setToastNotification(null);
      }}
    >
      ×
    </span>
  </button>
)}
{section === "Contact Messages" ? (
  <div className="admin-content contact-messages-page">
    <section className="contact-messages-header">
      <div>
        <div className="admin-eyebrow">SMARTFIND ADMINISTRATION</div>
        <h1>Contact Messages</h1>
        <p>Review and manage messages received from SmartFind users.</p>
      </div>

      <button
        className="admin-refresh-button"
        onClick={loadContactMessages}
        disabled={contactMessagesLoading}
      >
        {contactMessagesLoading ? "Loading..." : "↻ Refresh Messages"}
      </button>
    </section>

    {contactMessagesError && (
      <div className="admin-error">{contactMessagesError}</div>
    )}

    {contactMessagesLoading ? (
      <div className="contact-messages-empty">
        <p>Loading messages...</p>
      </div>
    ) : contactMessages.length === 0 ? (
      <div className="contact-messages-empty">
        <span>✉</span>
        <h2>No messages yet</h2>
        <p>New messages from users will appear here.</p>
      </div>
    ) : (
      <div className="contact-messages-grid">
        {contactMessages.map((item) => (
          <article className="contact-message-card" key={item.id}>
            <div className="contact-message-card-top">
              <span className="contact-message-icon">✉</span>
              <span className="contact-message-date">
                {item.created_at
                  ? new Date(item.created_at).toLocaleString()
                  : "Date unavailable"}
              </span>
            </div>

            <h2>{item.subject || "No subject"}</h2>

            <div className="contact-message-details">
              <p><strong>Name:</strong> {item.name || "-"}</p>
              
              <p><strong>Phone:</strong> {item.phone || "-"}</p>
            </div>

            <div className="contact-message-body">
              <strong>Message</strong>
              <p>{item.message || item.text || "-"}</p>
            </div>

            <div className="contact-message-actions">
              <button
                type="button"
                onClick={() => editContactMessage(item)}
              >
                Edit Message
              </button>

              <button
                type="button"
                onClick={() => deleteContactMessage(item)}
              >
                Delete
              </button>
            </div>
          </article>
        ))}
      </div>
    )}

    <div className="admin-table-footer">
      Total contact messages: {contactMessages.length}
    </div>
  </div>
) : section === "Claims Management" ? (
  <div className="admin-content">
    <AdminClaims />
  </div>
) : section === "Overview" ? (
          <div className="admin-content">
            <section className="admin-welcome">
              <div>
                <div className="admin-eyebrow">
                  <span>✦</span> ADMINISTRATION CENTER
                </div>
                <h1>Welcome back, Administrator.</h1>
                <p>
                  Manage your SmartFind platform from one central dashboard.
                </p>
              </div>

              <button
                className="admin-refresh-button"
                onClick={loadStats}
                disabled={loading}
              >
                <span>↻</span>
                {loading ? "Refreshing..." : "Refresh Data"}
              </button>
            </section>

            {statsError && <div className="admin-error">{statsError}</div>}

            <section className="admin-stat-grid">
              {statCards.map((card) => (
                <div className={`admin-stat-card ${card.color}`} key={card.title}>
                  <div className="admin-stat-top">
                    <span>{card.title}</span>
                    <div className="admin-stat-icon">{card.icon}</div>
                  </div>
                  <strong className="admin-stat-number">
                    {loading ? "..." : card.value}
                  </strong>
                  <small>{card.description}</small>
                  <div className="admin-stat-decoration" />
                </div>
              ))}
            </section>

            <section className="admin-overview-panel">
              <div className="admin-overview-content">
                <div className="admin-eyebrow">SMARTFIND CONTROL CENTER</div>
                <h2>Everything under control.</h2>
                <p>
                  Monitor registered users, lost belongings, found reports and
                  AI-powered matching activities through your administration
                  portal.
                </p>
                <div className="admin-feature-tags">
                  <span>✦ Smart Management</span>
                  <span>◇ Database Connected</span>
                  <span>✓ Admin Access</span>
                </div>
              </div>

              <div className="admin-overview-art">
                <div className="admin-art-orbit orbit-one" />
                <div className="admin-art-orbit orbit-two" />
                <div className="admin-art-circle">
                  <span>✦</span>
                </div>
              </div>
            </section>

            <section className="admin-quick-section">
              <div className="admin-section-heading">
                <div>
                  <h2>Platform Management</h2>
                  <p>Quick access to your dashboard sections</p>
                </div>
              </div>

              <div className="admin-quick-grid">
                {navigation.slice(1).map((item) => (
                  <button
                    key={item.name}
                    className="admin-quick-card"
                    onClick={() => loadSection(item.name)}
                  >
                    <span className="admin-quick-icon">{item.icon}</span>
                    <span className="admin-quick-title">{item.name}</span>
                    <span className="admin-quick-arrow">→</span>
                  </button>
                ))}
              </div>
            </section>
          </div>
        ) : sections[section] ? (
          <div className="admin-content">
            <section className="admin-welcome">
              <div>
                <div className="admin-eyebrow">DATABASE MANAGEMENT</div>
                <h1>{section}</h1>
                <p>
                  View and manage your {section.toLowerCase()} records.
                </p>
              </div>

              <button
                className="admin-refresh-button"
                onClick={() => loadSection(section)}
                disabled={sectionLoading}
              >
                <span>↻</span>
                {sectionLoading ? "Loading..." : "Refresh Data"}
              </button>
            </section>

            <section className="admin-user-panel">
              <div className="admin-user-heading">
                <div>
                  <h2>{section} Records</h2>
                  <p>Supabase database information</p>
                </div>
                <div className="admin-record-count">
                  {filteredRecords.length} RECORDS
                </div>
              </div>

              <div className="admin-search-wrapper">
                <span>⌕</span>
                <input
                  className="admin-search"
                  type="text"
                  placeholder={`Search ${section} records...`}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>

              {sectionLoading ? (
                <div className="admin-empty-state">
                  <div className="admin-loader" />
                  <p>Loading records from Supabase...</p>
                </div>
              ) : sectionError ? (
                <div className="admin-error">{sectionError}</div>
              ) : records.length === 0 ? (
                <div className="admin-empty-state">
                  <span>◇</span>
                  <h3>No records found</h3>
                  <p>There are currently no records in this table.</p>
                </div>
              ) : filteredRecords.length === 0 ? (
                <div className="admin-empty-state">
                  <span>⌕</span>
                  <h3>No matching records</h3>
                  <p>Try another search keyword.</p>
                </div>
             ) : (
  <>
    {section === "Lost Items" || section === "Found Items" ? (
      <div className="admin-notification-list">
        {filteredRecords.map((record, index) => (
          <article
            className="admin-notification-card"
            key={record.id ?? index}
            style={{ display: "block", marginBottom: "16px" }}
          >
            {record.image_url && (
              <img
                src={record.image_url}
                alt={record.item_name || "Reported item"}
                style={{
                  width: "100%",
                  maxWidth: "260px",
                  height: "180px",
                  objectFit: "cover",
                  borderRadius: "12px",
                  marginBottom: "14px",
                }}
              />
            )}

            <h3>{record.item_name || "Untitled Item"}</h3>
            <p><strong>Category:</strong> {record.category || "-"}</p>
            <p><strong>Description:</strong> {record.description || "-"}</p>
            <p><strong>Location:</strong> {record.location || "-"}</p>

            <p>
              <strong>
                {section === "Lost Items" ? "Lost Date:" : "Found Date:"}
              </strong>{" "}
              {formatDate(
                section === "Lost Items"
                  ? record.lost_date
                  : record.found_date
              )}
            </p>

            <p>
              <strong>Status:</strong>{" "}
              {String(record.status || "pending").toUpperCase()}
            </p>

            <p><strong>Report ID:</strong> {record.id}</p>
            <p><strong>User ID:</strong> {record.user_id || "-"}</p>
            <p><strong>Submitted:</strong> {formatDate(record.created_at)}</p>
            <div className="admin-record-actions">
  <button
    type="button"
    onClick={() => handleEditRecord(record)}
  >
    Edit
  </button>

  <button
    type="button"
    onClick={() => handleDeleteRecord(record)}
  >
    Delete
  </button>
</div>
          </article>
        ))}
      </div>
    ) : (
      <div className="admin-table-wrapper">
        <table className="admin-table">
          <thead>
            <tr>
              {columns.map((column) => (
  <th key={column}>
    {column.replace(/_/g, " ").toUpperCase()}
  </th>
))}

{["Lost Items", "Found Items"].includes(section) && (
  <th>ACTIONS</th>
)}
            </tr>
          </thead>
          <tbody>
            {filteredRecords.map((record, index) => (
              <tr key={record.id ?? index}>
                {columns.map((column) => (
  <td key={column}>{formatValue(record[column])}</td>
))}
{["Lost Items", "Found Items"].includes(section) && (
  <td className="admin-record-actions">
    <button onClick={() => handleEditRecord(record)}>
      Edit
    </button>

    <button onClick={() => handleDeleteRecord(record)}>
      Delete
    </button>
  </td>
)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}

   <div className="admin-table-footer">
  Showing up to 50 records from the database.
</div>
</>
)}
            </section>
          </div>
        ) : (
          <AdminExtraSection
            section={section}
            stats={stats}
            loading={loading}
            statsError={statsError}
            onRefresh={loadStats}
            activityLogs={activityLogs}
            activityLoading={activityLoading}
            activityError={activityError}
            onRefreshActivity={loadActivityLogs}
            portalSettings={portalSettings}
            updateSetting={updateSetting}
            settingsLoading={settingsLoading}
            settingsSaving={settingsSaving}
            settingsError={settingsError}
            settingsMessage={settingsMessage}
            onSaveSettings={savePortalSettings}
            onRefreshSettings={loadPortalSettings}
            notifications={notifications}
            notificationsLoading={notificationsLoading}
            notificationsError={notificationsError}
            unreadCount={unreadCount}
            soundEnabled={soundEnabled}
            setSoundEnabled={setSoundEnabled}
            onRefreshNotifications={loadNotifications}
            onMarkRead={markNotificationRead}
            onMarkAllRead={markAllNotificationsRead}
            onDeleteNotification={deleteNotification}
            notificationActionLoading={notificationActionLoading}
            approvalReports={approvalReports}
            approvalLoading={approvalLoading}
            approvalError={approvalError}
            approvalActionId={approvalActionId}
            onRefreshApprovals={loadApprovalReports}
            onUpdateApproval={updateReportApproval}
          />
        )}

        <footer className="admin-footer">
          <span>✦ SMARTFIND</span>
          <span>Administration Portal · Secure Management</span>
        </footer>
      </main>
    </div>
  );
}

function AdminExtraSection({
  section,
  stats,
  loading,
  statsError,
  onRefresh,
  activityLogs,
  activityLoading,
  activityError,
  onRefreshActivity,
  portalSettings,
  updateSetting,
  settingsLoading,
  settingsSaving,
  settingsError,
  settingsMessage,
  onSaveSettings,
  onRefreshSettings,
  notifications,
  notificationsLoading,
  notificationsError,
  unreadCount,
  soundEnabled,
  setSoundEnabled,
  onRefreshNotifications,
  onMarkRead,
  onMarkAllRead,
  onDeleteNotification,
  notificationActionLoading,
  approvalReports,
  approvalLoading,
  approvalError,
  approvalActionId,
  onRefreshApprovals,
  onUpdateApproval,
}) {
  const analyticsItems = [
    { label: "Registered Users", value: Number(stats.users) || 0, color: "users" },
    { label: "Lost Items", value: Number(stats.lost) || 0, color: "lost" },
    { label: "Found Items", value: Number(stats.found) || 0, color: "found" },
    { label: "AI Matches", value: Number(stats.matches) || 0, color: "matches" },
  ];

  const analyticsMax = Math.max(
    ...analyticsItems.map((item) => item.value),
    1
  );

  const settingsCardStyle = {
    background: "rgba(255,255,255,0.045)",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: "16px",
    padding: "22px",
    marginTop: "18px",
  };

  const fieldStyle = {
    width: "100%",
    boxSizing: "border-box",
    padding: "12px 14px",
    marginTop: "9px",
    borderRadius: "9px",
    border: "1px solid rgba(255,255,255,0.22)",
    background: "rgba(5,15,35,0.65)",
    color: "white",
    outline: "none",
    fontSize: "14px",
  };

  const toggleRowStyle = {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "16px",
    padding: "16px 0",
    borderBottom: "1px solid rgba(255,255,255,0.10)",
  };

  const labelStyle = {
    display: "block",
    fontWeight: "600",
    marginBottom: "4px",
  };

  function settingToggle(title, description, key) {
    return (
      <div style={toggleRowStyle} key={key}>
        <div>
          <strong style={{ display: "block", marginBottom: "5px" }}>
            {title}
          </strong>
          <small style={{ opacity: 0.75 }}>{description}</small>
        </div>

        <label
          style={{
            display: "flex",
            alignItems: "center",
            gap: "9px",
            cursor:
              settingsLoading || settingsSaving ? "not-allowed" : "pointer",
            whiteSpace: "nowrap",
          }}
        >
          <input
            type="checkbox"
            checked={Boolean(portalSettings[key])}
            disabled={settingsLoading || settingsSaving}
            onChange={(event) => updateSetting(key, event.target.checked)}
            style={{
              width: "19px",
              height: "19px",
              accentColor: "#d9b56d",
              cursor: "pointer",
            }}
          />
          <span style={{ fontSize: "13px", fontWeight: "600" }}>
            {portalSettings[key] ? "Enabled" : "Disabled"}
          </span>
        </label>
      </div>
    );
  }

  return (
    <div className="admin-content">
      <section className="admin-welcome">
        <div>
          <div className="admin-eyebrow">SMARTFIND ADMINISTRATION</div>
          <h1>{section}</h1>
          <p>Manage your SmartFind platform.</p>
        </div>

        {section === "Analytics" && (
          <button className="admin-refresh-button" onClick={onRefresh} disabled={loading}>
            <span>↻</span>
            {loading ? "Refreshing..." : "Refresh Analytics"}
          </button>
        )}

        {section === "Activity Logs" && (
          <button
            className="admin-refresh-button"
            onClick={onRefreshActivity}
            disabled={activityLoading}
          >
            <span>↻</span>
            {activityLoading ? "Loading..." : "Refresh Logs"}
          </button>
        )}

        {section === "Settings" && (
          <button
            className="admin-refresh-button"
            onClick={onRefreshSettings}
            disabled={settingsLoading || settingsSaving}
          >
            <span>↻</span>
            {settingsLoading ? "Loading..." : "Reload Settings"}
          </button>
        )}

        {section === "Notifications" && (
          <button
            className="admin-refresh-button"
            onClick={onRefreshNotifications}
            disabled={notificationsLoading}
          >
            <span>↻</span>
            {notificationsLoading ? "Refreshing..." : "Refresh Notifications"}
          </button>
        )}

        {section === "Report Approvals" && (
          <button
            className="admin-refresh-button"
            onClick={onRefreshApprovals}
            disabled={approvalLoading}
          >
            <span>↻</span>
            {approvalLoading ? "Loading..." : "Refresh Reports"}
          </button>
        )}
      </section>

      {/* REPORT APPROVALS */}
      {section === "Report Approvals" && (
        <section className="admin-user-panel extra-section-panel">
          <div className="admin-extra-icon">✓</div>
          <h2>Report Approvals</h2>
          <p>Review and manage submitted lost and found reports.</p>

          {approvalError && (
  <div
    style={{
      color: "#991b1b",
      backgroundColor: "#fee2e2",
      border: "1px solid #fca5a5",
      padding: "14px",
      borderRadius: "8px",
      fontWeight: "700",
      marginBottom: "15px",
      whiteSpace: "pre-wrap",
    }}
  >
    {approvalError}
  </div>
)}

          {approvalLoading ? (
            <div className="admin-empty-state">
              <div className="admin-loader" />
              <p>Loading reports...</p>
            </div>
          ) : approvalReports.length === 0 ? (
            <div className="admin-empty-state">
              <span>✓</span>
              <h3>No reports found</h3>
              <p>Lost and found reports will appear here.</p>
            </div>
          ) : (
            <div className="admin-notification-list">
              {approvalReports.map((report) => {
                const status = String(
                  report.status || "pending"
                ).toLowerCase();

                const actionId = `${report.report_table}-${report.id}`;

                const statusColor =
                  status === "approved"
                    ? "#22c55e"
                    : status === "rejected"
                    ? "#ef4444"
                    : "#f59e0b";

                return (
                  <article
                    className="admin-notification-card"
                    key={actionId}
                    style={{ display: "block" }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: "12px",
                        flexWrap: "wrap",
                      }}
                    >
                      <strong>{report.report_type}</strong>
                      <strong style={{ color: statusColor }}>
                        {status.toUpperCase()}
                      </strong>
                    </div>

                    <h3 style={{ marginTop: "14px" }}>
                      {report.title ||
                        report.item_name ||
                        report.name ||
                        "Untitled Report"}
                    </h3>

                    <p>
                      {report.description ||
                        report.details ||
                        "No description provided."}
                    </p>

                    <div className="admin-notification-meta">
                      <span>
                        Report ID: {String(report.id).slice(0, 12)}
                      </span>
                      <span>{formatDate(report.created_at)}</span>
                    </div>

                    {status === "pending" ? (
                      <div
                        style={{
                          display: "flex",
                          gap: "10px",
                          flexWrap: "wrap",
                          marginTop: "16px",
                        }}
                      >
                        <button
                          type="button"
                          className="admin-notification-action"
                          disabled={approvalActionId !== null}
                          onClick={() => onUpdateApproval(report, "approved")}
                        >
                          {approvalActionId === actionId
                            ? "Updating..."
                            : "✓ Approve"}
                        </button>

                        <button
                          type="button"
                          className="admin-notification-action"
                          disabled={approvalActionId !== null}
                          onClick={() => onUpdateApproval(report, "rejected")}
                          style={{
                            background: "#b83242",
                            color: "white",
                          }}
                        >
                          {approvalActionId === actionId
                            ? "Updating..."
                            : "✕ Reject"}
                        </button>
                      </div>
                    ) : (
                      <p
                        style={{
                          color: statusColor,
                          fontWeight: "700",
                          marginTop: "14px",
                        }}
                      >
                        This report has been {status}.
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          <div className="admin-table-footer">
            Total reports: {approvalReports.length} · Pending:{" "}
            {approvalReports.filter(
              (report) =>
                String(report.status || "pending").toLowerCase() === "pending"
            ).length}
          </div>
        </section>
      )}

      {/* NOTIFICATIONS */}
      {section === "Notifications" && (
        <section className="admin-user-panel extra-section-panel">
          <div className="admin-notifications-heading">
            <div>
              <div className="admin-extra-icon">♧</div>
              <h2>SmartFind Notifications</h2>
              <p>All notifications received by your administration portal.</p>
            </div>

            <div className="admin-unread-summary">
              <strong>{unreadCount}</strong>
              <span>UNREAD</span>
            </div>
          </div>

          <div className="admin-notification-toolbar">
            <label className="admin-sound-toggle">
              <input
                type="checkbox"
                checked={soundEnabled}
                onChange={(event) => setSoundEnabled(event.target.checked)}
              />
              <span>Notification sound</span>
              <strong>{soundEnabled ? "ON" : "OFF"}</strong>
            </label>

            <button
              type="button"
              className="admin-notification-action"
              onClick={onMarkAllRead}
              disabled={unreadCount === 0 || notificationActionLoading}
            >
              {notificationActionLoading
                ? "Updating..."
                : "✓ Mark all as read"}
            </button>
          </div>

          {notificationsError && (
            <div className="admin-error">{notificationsError}</div>
          )}

          {notificationsLoading ? (
            <div className="admin-empty-state">
              <div className="admin-loader" />
              <p>Loading notifications...</p>
            </div>
          ) : notifications.length === 0 ? (
            <div className="admin-empty-state">
              <span>♧</span>
              <h3>No notifications yet</h3>
              <p>
                New notifications added to your SmartFind notifications
                database will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="admin-notification-list">
              {notifications.map((notification) => (
                <article
                  className={`admin-notification-card ${
                    notification.is_read ? "is-read" : "is-unread"
                  }`}
                  key={notification.id}
                >
                  <div
                    className="admin-notification-type-dot"
                    style={{
                      background: getNotificationColor(notification.type),
                    }}
                  />

                  <div className="admin-notification-details">
                    <div className="admin-notification-title-row">
                      <h3>{notification.title}</h3>
                      {!notification.is_read && (
                        <span className="admin-unread-label">NEW</span>
                      )}
                    </div>

                    <p>{notification.message}</p>

                    <div className="admin-notification-meta">
                      <span className="admin-notification-type">
                        {notification.type || "info"}
                      </span>
                      <span>{formatDate(notification.created_at)}</span>
                    </div>
                  </div>

                  <div className="admin-notification-buttons">
                    {!notification.is_read && (
                      <button
                        type="button"
                        onClick={() => onMarkRead(notification.id)}
                        title="Mark as read"
                      >
                        ✓
                      </button>
                    )}

                    <button
                      type="button"
                      className="admin-notification-delete"
                      onClick={() => onDeleteNotification(notification.id)}
                      title="Delete notification"
                    >
                      ×
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          <div className="admin-table-footer">
            Showing the latest {notifications.length} notifications.
          </div>
        </section>
      )}

      {/* ANALYTICS */}
      {section === "Analytics" && (
        <section className="admin-user-panel extra-section-panel analytics-panel">
          <div className="admin-extra-icon">▥</div>
          <h2>SmartFind Analytics</h2>
          <p className="analytics-panel-description">
            Live statistics from your SmartFind database.
          </p>

          {statsError && <div className="admin-error">{statsError}</div>}

          {loading ? (
            <div className="admin-empty-state">
              <div className="admin-loader" />
              <p>Loading analytics from Supabase...</p>
            </div>
          ) : (
            <div className="admin-analytics-chart">
              <h3>Platform Activity Overview</h3>
              <p className="analytics-subtitle">
                Comparison of registered users, lost reports, found reports
                and AI matches
              </p>

              <div className="analytics-bars">
                {analyticsItems.map((item) => {
                  const barHeight =
                    item.value === 0
                      ? 0
                      : Math.max(8, (item.value / analyticsMax) * 100);

                  return (
                    <div className="analytics-bar-item" key={item.color}>
                      <span className="analytics-value">{item.value}</span>
                      <div className="analytics-bar-track">
                        <div
                          className={`analytics-bar ${item.color}-bar`}
                          style={{ height: `${barHeight}%` }}
                        />
                      </div>
                      <span className="analytics-label">{item.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* ACTIVITY LOGS */}
      {section === "Activity Logs" && (
        <section className="admin-user-panel extra-section-panel activity-logs-panel">
          <div className="admin-extra-icon">◷</div>
          <h2>Activity History</h2>
          <p>
            Track administrator and user activities recorded in SmartFind.
          </p>

          {activityError && (
            <div className="admin-error">{activityError}</div>
          )}

          {activityLoading ? (
            <div className="admin-empty-state">
              <div className="admin-loader" />
              <p>Loading activity history...</p>
            </div>
          ) : activityLogs.length === 0 && !activityError ? (
            <div className="admin-empty-state">
              <span>◷</span>
              <h3>No activities recorded yet</h3>
              <p>
                Administrator and user activities will appear here when they
                are recorded.
              </p>
            </div>
          ) : (
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>USER EMAIL</th>
                    <th>ROLE</th>
                    <th>ACTION</th>
                    <th>DESCRIPTION</th>
                    <th>DATE &amp; TIME</th>
                  </tr>
                </thead>
                <tbody>
                  {activityLogs.map((log) => (
                    <tr key={log.id}>
                      <td>{log.user_email || "-"}</td>
                      <td>{log.user_role || "-"}</td>
                      <td>{log.action || "-"}</td>
                      <td>{log.description || "-"}</td>
                      <td>{formatDate(log.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="admin-table-footer">
            Showing the latest 100 activity records.
          </div>
        </section>
      )}

      {/* SETTINGS */}
      {section === "Settings" && (
        <section className="admin-user-panel extra-section-panel">
          <div className="admin-extra-icon">⚙</div>
          <h2>Portal Settings</h2>
          <p>Configure and manage your SmartFind administration portal.</p>

          {settingsError && (
            <div className="admin-error" style={{ marginTop: "18px" }}>
              {settingsError}
            </div>
          )}

          {settingsMessage && (
            <div
              role="status"
              style={{
                marginTop: "18px",
                padding: "13px 16px",
                borderRadius: "9px",
                color: "#b9f5cf",
                background: "rgba(25,150,85,0.15)",
                border: "1px solid rgba(80,210,130,0.35)",
              }}
            >
              ✓ {settingsMessage}
            </div>
          )}

          {settingsLoading ? (
            <div className="admin-empty-state">
              <div className="admin-loader" />
              <p>Loading portal settings from Supabase...</p>
            </div>
          ) : (
            <>
              <div style={settingsCardStyle}>
                <h3 style={{ marginTop: 0 }}>Portal Information</h3>
                <p style={{ opacity: 0.75 }}>
                  Change your portal name and administrator contact email.
                </p>

                <label style={labelStyle} htmlFor="portal-name">
                  Portal Name
                </label>
                <input
                  id="portal-name"
                  type="text"
                  value={portalSettings.portal_name}
                  onChange={(event) =>
                    updateSetting("portal_name", event.target.value)
                  }
                  style={fieldStyle}
                  disabled={settingsSaving}
                  placeholder="Enter portal name"
                />

                <label
                  style={{ ...labelStyle, marginTop: "18px" }}
                  htmlFor="portal-email"
                >
                  Admin Contact Email
                </label>
                <input
                  id="portal-email"
                  type="email"
                  value={portalSettings.contact_email}
                  onChange={(event) =>
                    updateSetting("contact_email", event.target.value)
                  }
                  style={fieldStyle}
                  disabled={settingsSaving}
                  placeholder="Enter contact email"
                />
              </div>

              <div style={settingsCardStyle}>
                <h3 style={{ marginTop: 0 }}>User Registration</h3>
                <p style={{ opacity: 0.75 }}>
                  Control whether new users can register on SmartFind.
                </p>
                {settingToggle(
                  "Allow User Registration",
                  "When disabled, new users should not be allowed to register.",
                  "registrations_enabled"
                )}
              </div>

              <div style={settingsCardStyle}>
                <h3 style={{ marginTop: 0 }}>Report Management</h3>
                <p style={{ opacity: 0.75 }}>
                  Choose whether submitted reports require administrator
                  approval.
                </p>
                {settingToggle(
                  "Require Report Approval",
                  "Reports should be reviewed before being published.",
                  "reports_require_approval"
                )}
              </div>

              <div style={settingsCardStyle}>
                <h3 style={{ marginTop: 0 }}>Notification Settings</h3>
                <p style={{ opacity: 0.75 }}>
                  Control the email notification preference for the portal.
                </p>
                {settingToggle(
                  "Email Notifications",
                  "Enable or disable email notifications for the portal.",
                  "email_notifications_enabled"
                )}
              </div>

              <div style={settingsCardStyle}>
                <h3 style={{ marginTop: 0 }}>Maintenance Mode</h3>
                <p style={{ opacity: 0.75 }}>
                  Set whether the portal should be placed in maintenance mode.
                </p>
                {settingToggle(
                  "Enable Maintenance Mode",
                  "When enabled, the application should restrict normal user access.",
                  "maintenance_mode"
                )}
              </div>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "12px",
                  marginTop: "24px",
                }}
              >
                <button
                  type="button"
                  onClick={onSaveSettings}
                  disabled={settingsSaving}
                  style={{
                    padding: "13px 24px",
                    border: "none",
                    borderRadius: "9px",
                    background: "#d8b56b",
                    color: "#17213a",
                    fontWeight: "700",
                    cursor: settingsSaving ? "not-allowed" : "pointer",
                    opacity: settingsSaving ? 0.65 : 1,
                  }}
                >
                  {settingsSaving ? "Saving Settings..." : "Save Settings"}
                </button>

                <button
                  type="button"
                  onClick={onRefreshSettings}
                  disabled={settingsSaving || settingsLoading}
                  style={{
                    padding: "13px 24px",
                    border: "1px solid rgba(255,255,255,0.3)",
                    borderRadius: "9px",
                    background: "transparent",
                    color: "white",
                    fontWeight: "600",
                    cursor: "pointer",
                  }}
                >
                  Reset to Saved Settings
                </button>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}
