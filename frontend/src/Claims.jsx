import { useEffect, useState } from "react";
import { supabase } from "./lib/supabaseClient";
import "./Claims.css";

function Claims({ onBack }) {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [view, setView] = useState("submitted");

  useEffect(() => {
    loadClaims();
  }, []);

  async function loadClaims() {
    setLoading(true);
    setError("");

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      const user = authData.user;

      if (!user) {
        throw new Error("Please log in to view your claims.");
      }

      const { data, error: claimsError } = await supabase
        .from("claims")
        .select("*")
        .order("created_at", { ascending: false });

      if (claimsError) throw claimsError;

      const allClaims = data || [];

      const relevantClaims = allClaims.filter((claim) =>
        view === "submitted"
          ? claim.claimant_id === user.id
          : claim.owner_id === user.id
      );

      const lostIds = relevantClaims
        .filter((claim) => claim.item_type === "lost")
        .map((claim) => claim.item_id);

      const foundIds = relevantClaims
        .filter((claim) => claim.item_type === "found")
        .map((claim) => claim.item_id);

      let lostItems = [];
      let foundItems = [];

      if (lostIds.length > 0) {
        const { data, error } = await supabase
          .from("lost_items")
          .select("id, item_name, category, image_url")
          .in("id", lostIds);

        if (error) throw error;
        lostItems = data || [];
      }

      if (foundIds.length > 0) {
        const { data, error } = await supabase
          .from("found_items")
          .select("id, item_name, category, image_url")
          .in("id", foundIds);

        if (error) throw error;
        foundItems = data || [];
      }

      const itemMap = new Map(
        [...lostItems, ...foundItems].map((item) => [
          String(item.id),
          item,
        ])
      );

      const enrichedClaims = relevantClaims.map((claim) => ({
        ...claim,
        item: itemMap.get(String(claim.item_id)) || null,
      }));

      setClaims(enrichedClaims);
    } catch (err) {
      setError(err.message || "Unable to load claims.");
    } finally {
      setLoading(false);
    }
  }

  const filteredClaims = claims.filter((claim) => {
    const statusMatch =
      filter === "All" ||
      claim.status?.toLowerCase() === filter.toLowerCase();

    const itemName = claim.item?.item_name || "";
    const message = claim.claim_message || "";

    const searchMatch =
      itemName.toLowerCase().includes(search.toLowerCase()) ||
      message.toLowerCase().includes(search.toLowerCase());

    return statusMatch && searchMatch;
  });

  function formatDate(date) {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  return (
    <div className="claims-page">
      <div className="claims-container">

        <button className="claims-back" onClick={onBack}>
          ← Back to Dashboard
        </button>

        <header className="claims-header">
          <span className="claims-eyebrow">
            SMARTFIND • CLAIM MANAGEMENT
          </span>

          <h1>My Claims</h1>

          <p>
            Track your submitted requests and manage claims
            received for your reported items.
          </p>
        </header>

        <div className="claims-tabs">
          <button
            className={view === "submitted" ? "active" : ""}
            onClick={() => setView("submitted")}
          >
            Claims Submitted
          </button>

          <button
            className={view === "received" ? "active" : ""}
            onClick={() => setView("received")}
          >
            Claims Received
          </button>
        </div>

        <div className="claims-toolbar">
          <input
            type="text"
            placeholder="Search item or claim message..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        {loading ? (
          <div className="claims-message">
            Loading your claims...
          </div>
        ) : error ? (
          <div className="claims-message claims-error">
            {error}
          </div>
        ) : filteredClaims.length === 0 ? (
          <div className="claims-empty">
            <div className="claims-empty-icon">◇</div>
            <h2>No claims found</h2>
            <p>
              {view === "submitted"
                ? "You have not submitted any claims yet."
                : "There are no claims on your reported items yet."}
            </p>
          </div>
        ) : (
          <div className="claims-grid">
            {filteredClaims.map((claim) => (
              <article className="claim-card" key={claim.id}>
                <div className="claim-card-top">
                  <span className="claim-type">
                    {claim.item_type === "lost"
                      ? "Lost Item"
                      : "Found Item"}
                  </span>

                  <span
                    className={`claim-status ${(
                      claim.status || "pending"
                    ).toLowerCase()}`}
                  >
                    {claim.status || "Pending"}
                  </span>
                </div>

                {claim.item?.image_url ? (
                  <img
                    className="claim-image"
                    src={claim.item.image_url}
                    alt={claim.item.item_name || "Claimed item"}
                  />
                ) : (
                  <div className="claim-image claim-image-empty">
                    ◇
                  </div>
                )}

                <div className="claim-card-content">
                  <h2>
                    {claim.item?.item_name || "Reported Item"}
                  </h2>

                  <p className="claim-category">
                    {claim.item?.category || "Other"}
                  </p>

                  <div className="claim-message-box">
                    <span>Claim Message</span>
                    <p>
                      {claim.claim_message ||
                        "No message provided."}
                    </p>
                  </div>

                  <div className="claim-meta">
                    <span>Claim ID</span>
                    <strong>#{claim.id}</strong>
                  </div>

                  <div className="claim-meta">
                    <span>Submitted on</span>
                    <strong>{formatDate(claim.created_at)}</strong>
                  </div>

                  <div className="claim-role">
                    {view === "submitted"
                      ? "You submitted this claim"
                      : "Someone submitted a claim for your item"}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        <button
          className="claims-refresh"
          onClick={loadClaims}
          disabled={loading}
        >
          ↻ Refresh Claims
        </button>

      </div>
    </div>
  );
}

export default Claims;