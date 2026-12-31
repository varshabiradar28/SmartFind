import { useEffect, useState } from "react";
import { supabase } from "./lib/supabaseClient";
import "./AIMatches.css";
import GoogleMapLink from "./GoogleMapLink";

function AIMatches({ onBack }) {
  const [matches, setMatches] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingMatchId, setUpdatingMatchId] = useState(null);

  useEffect(() => {
    loadMatches();

    const channel = supabase
      .channel("ai-matches-live-updates")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "matches"
        },
        () => {
          loadMatches();
        }
      )
      .subscribe();

    const handleFocus = () => {
      loadMatches();
    };

    window.addEventListener("focus", handleFocus);

    return () => {
      supabase.removeChannel(channel);
      window.removeEventListener("focus", handleFocus);
    };
  }, []);

  async function loadMatches() {
    setLoading(true);
    setError("");

    try {
      const { data: matchRows, error: matchError } =
        await supabase
          .from("matches")
          .select("*")
          .order("created_at", { ascending: false });

      if (matchError) throw matchError;

      if (!matchRows || matchRows.length === 0) {
        setMatches([]);
        setSelectedMatch(null);
        return;
      }

      const lostIds = [
        ...new Set(
          matchRows.map((m) => m.lost_item_id).filter(Boolean)
        )
      ];

      const foundIds = [
        ...new Set(
          matchRows.map((m) => m.found_item_id).filter(Boolean)
        )
      ];

      const [lostResult, foundResult] = await Promise.all([
        lostIds.length
          ? supabase
              .from("lost_items")
              .select("*")
              .in("id", lostIds)
          : Promise.resolve({ data: [], error: null }),

        foundIds.length
          ? supabase
              .from("found_items")
              .select("*")
              .in("id", foundIds)
          : Promise.resolve({ data: [], error: null })
      ]);

      if (lostResult.error) throw lostResult.error;
      if (foundResult.error) throw foundResult.error;

      const lostMap = new Map(
        (lostResult.data || []).map((item) => [
          String(item.id),
          item
        ])
      );

      const foundMap = new Map(
        (foundResult.data || []).map((item) => [
          String(item.id),
          item
        ])
      );

      const updatedMatches = matchRows.map((match) => ({
        ...match,
        lostItem:
          lostMap.get(String(match.lost_item_id)) || null,
        foundItem:
          foundMap.get(String(match.found_item_id)) || null
      }));

      setMatches(updatedMatches);

      setSelectedMatch((current) => {
        if (!current) return null;

        return (
          updatedMatches.find(
            (match) => String(match.id) === String(current.id)
          ) || null
        );
      });
    } catch (err) {
      setError(err.message || "Unable to load AI matches.");
    } finally {
      setLoading(false);
    }
  }

  // UPDATE MATCH STATUS: CONFIRM OR REJECT

  async function updateMatchStatus(matchId, newStatus) {
    if (updatingMatchId !== null) return;

    if (!["confirmed", "rejected"].includes(newStatus)) {
      return;
    }

    const action =
      newStatus === "confirmed" ? "Confirm" : "Reject";

    const shouldContinue = window.confirm(
      `Are you sure you want to ${action} this match?`
    );

    if (!shouldContinue) return;

    setUpdatingMatchId(matchId);

    try {
      const { data, error: functionError } =
        await supabase.functions.invoke("save-match", {
          body: {
            match_id: Number(matchId),
            status: newStatus
          }
        });

      if (functionError) {
        throw functionError;
      }

      if (!data || !data.success) {
        throw new Error(
          data?.error || "Match status update failed."
        );
      }

      await loadMatches();

      window.alert(
        newStatus === "confirmed"
          ? "Match confirmed successfully!"
          : "Match rejected successfully!"
      );

    } catch (err) {
      console.error("Match status update error:", err);

      window.alert(
        err.message || "Unable to update match status."
      );
    } finally {
      setUpdatingMatchId(null);
    }
  }

  function getPercentage(score) {
    const number = Number(score);

    if (!Number.isFinite(number)) return 0;

    const percentage = number <= 1 ? number * 100 : number;

    return Math.max(
      0,
      Math.min(100, Math.round(percentage))
    );
  }

  function formatDate(date) {
    if (!date) return "Not provided";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return date;

    return parsedDate.toLocaleDateString();
  }

  function getStatus(status) {
    const value = String(status || "Pending").toLowerCase();

    if (
      value.includes("confirm") ||
      value.includes("approv")
    ) {
      return "Confirmed";
    }

    if (value.includes("reject")) {
      return "Rejected";
    }

    return "Pending";
  }

  const counts = {
    All: matches.length,
    Pending: matches.filter(
      (m) => getStatus(m.status) === "Pending"
    ).length,
    Confirmed: matches.filter(
      (m) => getStatus(m.status) === "Confirmed"
    ).length,
    Rejected: matches.filter(
      (m) => getStatus(m.status) === "Rejected"
    ).length
  };

  const filteredMatches = matches.filter((match) => {
    const lost = match.lostItem || {};
    const found = match.foundItem || {};

    const searchText = [
      lost.item_name,
      found.item_name,
      lost.category,
      found.category,
      lost.location,
      found.location
    ]
      .join(" ")
      .toLowerCase();

    const matchesSearch = searchText.includes(
      search.toLowerCase()
    );

    const status = getStatus(match.status);
    const matchesFilter =
      filter === "All" || status === filter;

    return matchesSearch && matchesFilter;
  });

  function renderItem(item, type) {
    if (!item) {
      return (
        <div className="ai-missing-item">
          <span>⚠️</span>
          <p>{type} item details are unavailable.</p>
        </div>
      );
    }

    const image = item.image_url;
    const date =
      type === "Lost" ? item.lost_date : item.found_date;

    return (
      <div
        className={`ai-item-panel ${type.toLowerCase()}-panel`}
      >
        <div className="ai-item-image">
          {image ? (
            <img
              src={image}
              alt={item.item_name || type + " item"}
            />
          ) : (
            <span>📦</span>
          )}
        </div>

        <span
          className={`ai-item-label ${type.toLowerCase()}-label`}
        >
          {type} Item
        </span>

        <h3>{item.item_name || "Unnamed Item"}</h3>

        <p className="ai-item-category">
          {item.category || "Other"}
        </p>

        <p className="ai-item-description">
          {item.description || "No description provided."}
        </p>

        <div className="ai-item-info">
          <p>
            📍 {item.location || "Location not provided"}
          </p>

          {type === "Found" && item.location && (
            <GoogleMapLink location={item.location} />
          )}

          <p>📅 {formatDate(date)}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="ai-matches-page">
      <div className="ai-matches-container">

        <button className="ai-back-button" onClick={onBack}>
          ← Back to Dashboard
        </button>

        <header className="ai-hero">
          <span className="ai-hero-tag">
            SMARTFIND INTELLIGENCE
          </span>

          <h1>AI Match Center</h1>

          <p>
            Discover possible connections between lost and found
            belongings.
          </p>

          <div className="ai-hero-decoration">
            ✦ AI ✦
          </div>
        </header>

        {/* FOUR MATCH SUMMARY CARDS */}

        <div className="ai-summary">

          <div className="ai-summary-card purple-summary">
            <span>✦</span>
            <div>
              <strong>{counts.All}</strong>
              <p>Total Matches</p>
            </div>
          </div>

          <div className="ai-summary-card blue-summary">
            <span>⌕</span>
            <div>
              <strong>{counts.Pending}</strong>
              <p>Pending</p>
            </div>
          </div>

          <div className="ai-summary-card green-summary">
            <span>✓</span>
            <div>
              <strong>{counts.Confirmed}</strong>
              <p>Confirmed</p>
            </div>
          </div>

          <div className="ai-summary-card coral-summary">
            <span>✕</span>
            <div>
              <strong>{counts.Rejected}</strong>
              <p>Rejected</p>
            </div>
          </div>

        </div>

        {/* SEARCH AND STATUS FILTERS */}

        <section className="ai-search-section">

          <input
            type="text"
            placeholder="Search item name, category or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <div className="ai-filter-buttons">
            {["All", "Pending", "Confirmed", "Rejected"].map(
              (status) => (
                <button
                  key={status}
                  className={`ai-filter-button ${
                    filter === status ? "selected" : ""
                  }`}
                  onClick={() => setFilter(status)}
                >
                  {status} ({counts[status]})
                </button>
              )
            )}
          </div>

        </section>

        {/* MATCH RESULTS */}

        <div className="ai-results-heading">
          <div>
            <h2>Possible Matches</h2>
            <p>Compare lost and found item reports</p>
          </div>

          <span>{filteredMatches.length} results</span>
        </div>

        {loading ? (
          <div className="ai-message">
            Loading matches...
          </div>
        ) : error ? (
          <div className="ai-message ai-error">
            {error}
            <p>
              Check Supabase permissions and Realtime settings.
            </p>
          </div>
        ) : filteredMatches.length === 0 ? (
          <div className="ai-empty">
            <span>🤖</span>
            <h3>No matches available yet</h3>
            <p>
              New lost and found reports are compared
              automatically. Possible matches will appear here.
            </p>
          </div>
        ) : (
          <div className="ai-match-list">

            {filteredMatches.map((match) => {
              const percentage = getPercentage(
                match.similarity_score
              );

              const status = getStatus(match.status);

              return (
                <article
                  className="ai-match-card"
                  key={match.id}
                >
                  <div className="ai-match-top">

                    <span
                      className={`ai-status ${status.toLowerCase()}`}
                    >
                      {status}
                    </span>

                    <div className="ai-percentage">
                      <strong>{percentage}%</strong>
                      <span>Similarity score</span>
                    </div>

                  </div>

                  <div className="ai-comparison">

                    {renderItem(match.lostItem, "Lost")}

                    <div className="ai-connection">
                      <span>✦</span>
                      <small>Possible Match</small>
                      <span>↔</span>
                    </div>

                    {renderItem(match.foundItem, "Found")}

                  </div>

                  <div className="ai-match-footer">
                    <span>Match ID: {match.id}</span>

                    <div className="ai-match-actions">
                      {status === "Pending" && (
                        <>
                          <button
                            type="button"
                            className="ai-confirm-button"
                            onClick={() =>
                              updateMatchStatus(
                                match.id,
                                "confirmed"
                              )
                            }
                            disabled={updatingMatchId !== null}
                            style={{
                              background: "#16834a",
                              color: "#ffffff",
                              border: "none",
                              borderRadius: "9px",
                              padding: "10px 16px",
                              cursor: "pointer",
                              fontWeight: "600"
                            }}
                          >
                            {updatingMatchId === match.id
                              ? "Updating..."
                              : "✓ Confirm"}
                          </button>

                          <button
                            type="button"
                            className="ai-reject-button"
                            onClick={() =>
                              updateMatchStatus(
                                match.id,
                                "rejected"
                              )
                            }
                            disabled={updatingMatchId !== null}
                            style={{
                              background: "#c74646",
                              color: "#ffffff",
                              border: "none",
                              borderRadius: "9px",
                              padding: "10px 16px",
                              cursor: "pointer",
                              fontWeight: "600"
                            }}
                          >
                            ✕ Reject
                          </button>
                        </>
                      )}

                      <button
                        onClick={() => setSelectedMatch(match)}
                      >
                        View Details →
                      </button>
                    </div>
                  </div>

                </article>
              );
            })}

          </div>
        )}

        {/* MANUAL REFRESH */}

        <button
          className="ai-refresh-button"
          onClick={loadMatches}
          disabled={loading}
        >
          ↻ Refresh Matches
        </button>

        {/* MATCH DETAILS POPUP */}

        {selectedMatch && (
          <div
            className="ai-modal-overlay"
            onClick={() => setSelectedMatch(null)}
          >
            <div
              className="ai-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="ai-modal-close"
                onClick={() => setSelectedMatch(null)}
              >
                ×
              </button>

              <span className="ai-hero-tag">
                MATCH DETAILS
              </span>

              <h2>Possible Item Match</h2>

              <div className="ai-modal-score">
                {getPercentage(
                  selectedMatch.similarity_score
                )}%

                <span>Similarity score</span>
              </div>

              <p>
                <strong>Status:</strong>{" "}
                {getStatus(selectedMatch.status)}
              </p>

              <p>
                <strong>Match ID:</strong>{" "}
                {selectedMatch.id}
              </p>

              <p>
                <strong>Created:</strong>{" "}
                {formatDate(selectedMatch.created_at)}
              </p>

              <div className="ai-modal-items">
                {renderItem(selectedMatch.lostItem, "Lost")}
                {renderItem(selectedMatch.foundItem, "Found")}
              </div>

            </div>
          </div>
        )}

      </div>
    </div>
  );
}

export default AIMatches;