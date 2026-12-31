import { useEffect, useState } from "react";
import { supabase } from "./lib/supabaseClient";
import "./ItemDetails.css";

export default function ItemDetails({
  itemId,
  itemType,
  onBack,
  onClaim,
}) {
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    async function loadItem() {
      setLoading(true);
      setError("");
      setItem(null);

      if (!itemId || !["lost", "found"].includes(itemType)) {
        setError("Invalid item information.");
        setLoading(false);
        return;
      }

      const table =
        itemType === "lost" ? "lost_items" : "found_items";

      const dateColumn =
        itemType === "lost" ? "lost_date" : "found_date";

      const { data, error: fetchError } = await supabase
        .from(table)
        .select(
          `id,user_id,item_name,category,description,location,image_url,status,created_at,${dateColumn}`
        )
        .eq("id", itemId)
        .maybeSingle();

      if (!mounted) return;

      if (fetchError) {
        console.error(fetchError);
        setError("Unable to load item details.");
      } else if (!data) {
        setError("Item not found or you do not have permission to view it.");
      } else {
        setItem(data);
      }

      setLoading(false);
    }

    loadItem();

    return () => {
      mounted = false;
    };
  }, [itemId, itemType]);

  function formatDate(value) {
    if (!value) return "Not provided";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "Not available";

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  }

  if (loading) {
    return (
      <main className="item-details-page">
        <div className="item-details-card">
          <p className="item-details-loading">
            Loading item details...
          </p>
        </div>
      </main>
    );
  }

  if (error || !item) {
    return (
      <main className="item-details-page">
        <div className="item-details-card item-details-error">
          <h2>Unable to display item</h2>
          <p>{error || "Item information is unavailable."}</p>
          <button type="button" onClick={onBack}>
            ← Back
          </button>
        </div>
      </main>
    );
  }

  const reportType =
    itemType === "lost" ? "Lost Item" : "Found Item";

  const itemDate =
    itemType === "lost" ? item.lost_date : item.found_date;

  return (
    <main className="item-details-page">
      <div className="item-details-container">

        <button
          type="button"
          className="item-details-back"
          onClick={onBack}
        >
          ← Back
        </button>

        <section className="item-details-card">

          <div className="item-details-heading">
            <span className="item-details-eyebrow">
              SMARTFIND COMMUNITY
            </span>

            <h1>{item.item_name || "Unnamed Item"}</h1>

            <div className="item-details-badges">
              <span className="item-type-badge">
                {reportType}
              </span>

              <span className="item-status-badge">
                {item.status || "Pending"}
              </span>
            </div>
          </div>

          <div className="item-details-layout">

            <div className="item-details-image">
              {item.image_url ? (
                <img
                  src={item.image_url}
                  alt={item.item_name || "Reported item"}
                />
              ) : (
                <div className="item-no-image">
                  <span>◇</span>
                  <p>No photograph available</p>
                </div>
              )}
            </div>

            <div className="item-details-information">

              <div className="item-info-row">
                <span>Category</span>
                <strong>{item.category || "Other"}</strong>
              </div>

              <div className="item-info-row">
                <span>Location</span>
                <strong>{item.location || "Not provided"}</strong>
              </div>

              <div className="item-info-row">
                <span>
                  {itemType === "lost" ? "Date Lost" : "Date Found"}
                </span>
                <strong>{formatDate(itemDate)}</strong>
              </div>

              <div className="item-info-row">
                <span>Report Submitted</span>
                <strong>{formatDate(item.created_at)}</strong>
              </div>

              <div className="item-info-row">
                <span>Report Status</span>
                <strong>{item.status || "Pending"}</strong>
              </div>

            </div>
          </div>

          <div className="item-details-description">
            <h2>Item Description</h2>
            <p>
              {item.description ||
                "No additional description provided."}
            </p>
          </div>

          {typeof onClaim === "function" && (
            <div className="item-details-actions">
              <button
                type="button"
                className="item-claim-button"
                onClick={() => onClaim(item, itemType)}
              >
                Claim This Item →
              </button>
            </div>
          )}

        </section>

        <p className="item-details-footer">
          ✦ SMARTFIND — Helping lost things find their way home.
        </p>

      </div>
    </main>
  );
}