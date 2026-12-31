import { useEffect, useState } from "react";
import { supabase } from "./lib/supabaseClient";
import "./AdminClaims.css";

function AdminClaims({ onBack }) {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  useEffect(() => {
    loadClaims();
  }, []);

  async function loadClaims() {
    setLoading(true);
    setError("");

    try {
      const { data, error: claimsError } = await supabase
        .from("claims")
        .select("*")
        .order("created_at", { ascending: false });

      if (claimsError) throw claimsError;

      const allClaims = data || [];

      const lostIds = allClaims
        .filter((claim) => claim.item_type === "lost")
        .map((claim) => claim.item_id);

      const foundIds = allClaims
        .filter((claim) => claim.item_type === "found")
        .map((claim) => claim.item_id);

      let lostItems = [];
      let foundItems = [];

      if (lostIds.length) {
        const result = await supabase
          .from("lost_items")
          .select("id,item_name,category,image_url,location")
          .in("id", lostIds);

        if (result.error) throw result.error;
        lostItems = result.data || [];
      }

      if (foundIds.length) {
        const result = await supabase
          .from("found_items")
          .select("id,item_name,category,image_url,location")
          .in("id", foundIds);

        if (result.error) throw result.error;
        foundItems = result.data || [];
      }

      const itemMap = new Map(
        [...lostItems, ...foundItems].map((item) => [
          String(item.id),
          item,
        ])
      );

      setClaims(
        allClaims.map((claim) => ({
          ...claim,
          item: itemMap.get(String(claim.item_id)) || null,
        }))
      );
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
    const claimant = claim.claimant_id || "";

    const searchMatch = [
      itemName,
      message,
      claimant,
      claim.owner_id || "",
    ].some((value) =>
      value.toLowerCase().includes(search.toLowerCase())
    );

    return statusMatch && searchMatch;
  });

  const pending = claims.filter(
    (claim) => claim.status === "pending"
  ).length;

  const approved = claims.filter(
    (claim) => claim.status === "approved"
  ).length;

  const rejected = claims.filter(
    (claim) => claim.status === "rejected"
  ).length;
  async function handleEditClaim(claim) {
    const newStatus = window.prompt(
      "Enter claim status: pending, approved, or rejected",
      claim.status || "pending"
    );

    if (newStatus === null) return;

    const status = newStatus.trim().toLowerCase();

    if (!["pending", "approved", "rejected"].includes(status)) {
      window.alert("Please enter pending, approved, or rejected.");
      return;
    }

    try {
      const { error } = await supabase
        .from("claims")
        .update({ status })
        .eq("id", claim.id);

      if (error) throw error;

      window.alert("Claim status updated successfully!");
      await loadClaims();
    } catch (err) {
      window.alert("Unable to update claim: " + err.message);
    }
  }

  async function handleDeleteClaim(claim) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this claim?"
    );

    if (!confirmed) return;

    try {
      const { error } = await supabase
        .from("claims")
        .delete()
        .eq("id", claim.id);

      if (error) throw error;

      window.alert("Claim deleted successfully!");
      await loadClaims();
    } catch (err) {
      window.alert("Unable to delete claim: " + err.message);
    }
  }

  function formatDate(date) {
    if (!date) return "Unavailable";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  return (
    <div className="admin-claims-page">
      <div className="admin-claims-container">

        <button className="admin-claims-back" onClick={onBack}>
          ← Back to Admin Dashboard
        </button>

        <header className="admin-claims-header">
          <span>SMARTFIND / ADMINISTRATION</span>
          <h1>Claims Management</h1>
          <p>
            Monitor item recovery requests and review claim
            information submitted through SmartFind.
          </p>
        </header>

        <section className="admin-claims-stats">
          <div className="admin-claim-stat">
            <span>Total Claims</span>
            <strong>{claims.length}</strong>
          </div>

          <div className="admin-claim-stat pending-stat">
            <span>Pending</span>
            <strong>{pending}</strong>
          </div>

          <div className="admin-claim-stat approved-stat">
            <span>Approved</span>
            <strong>{approved}</strong>
          </div>

          <div className="admin-claim-stat rejected-stat">
            <span>Rejected</span>
            <strong>{rejected}</strong>
          </div>
        </section>

        <section className="admin-claims-panel">
          <div className="admin-claims-toolbar">
            <div>
              <h2>Claim Requests</h2>
              <p>Review submitted claim information</p>
            </div>

            <button
              className="admin-claims-refresh"
              onClick={loadClaims}
              disabled={loading}
            >
              ↻ Refresh
            </button>
          </div>

          <div className="admin-claims-filters">
            <input
              type="search"
              placeholder="Search item, message or user ID..."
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
            <div className="admin-claims-message">
              Loading claim records...
            </div>
          ) : error ? (
            <div className="admin-claims-message admin-claims-error">
              {error}
            </div>
          ) : filteredClaims.length === 0 ? (
            <div className="admin-claims-message">
              <h3>No claim records found</h3>
              <p>There are no claims matching your search.</p>
            </div>
          ) : (
            <div className="admin-claims-table-wrap">
              <table className="admin-claims-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Type</th>
                    <th>Claimant ID</th>
                    <th>Owner ID</th>
                    <th>Claim Message</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredClaims.map((claim) => (
                    <tr key={claim.id}>
                      <td>
                        <div className="admin-claim-item">
                          {claim.item?.image_url ? (
                            <img
                              src={claim.item.image_url}
                              alt={claim.item.item_name}
                            />
                          ) : (
                            <div className="admin-claim-no-image">
                              ◇
                            </div>
                          )}

                          <div>
                            <strong>
                              {claim.item?.item_name || "Unknown Item"}
                            </strong>
                            <small>
                              {claim.item?.category || "Other"}
                            </small>
                          </div>
                        </div>
                      </td>

                      <td>
                        {claim.item_type === "lost" ? "Lost" : "Found"}
                      </td>

                      <td className="admin-claim-id">
                        {claim.claimant_id}
                      </td>

                      <td className="admin-claim-id">
                        {claim.owner_id}
                      </td>

                      <td className="admin-claim-message">
                        {claim.claim_message || "No message"}
                      </td>

                      <td>{formatDate(claim.created_at)}</td>

                      <td>
                        <span
                          className={`admin-claim-status ${
                            (claim.status || "pending").toLowerCase()
                          }`}
                        >
                          {claim.status || "Pending"}
                        </span>
                      </td>
                      <td className="admin-claim-actions">
  <button
    type="button"
    onClick={() => handleEditClaim(claim)}
  >
    Edit
  </button>

  <button
    type="button"
    onClick={() => handleDeleteClaim(claim)}
  >
    Delete
  </button>
</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default AdminClaims;