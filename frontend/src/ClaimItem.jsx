import { useState } from "react";
import { supabase } from "./lib/supabaseClient";
import "./ClaimItem.css";

function ClaimItem({ item, itemType, onBack, onSubmitted }) {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!item?.id || !item?.user_id) {
      setError("Item details or owner information is missing.");
      return;
    }

    if (itemType !== "lost" && itemType !== "found") {
      setError("Invalid item type.");
      return;
    }

    setLoading(true);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) throw new Error("Please log in first.");

      if (user.id === item.user_id) {
        throw new Error("You cannot claim your own report.");
      }

      const { data: existingClaim, error: checkError } =
        await supabase
          .from("claims")
          .select("id")
          .eq("item_id", item.id)
          .eq("item_type", itemType)
          .eq("claimant_id", user.id)
          .eq("status", "pending")
          .maybeSingle();

      if (checkError) throw checkError;

      if (existingClaim) {
        throw new Error("You already have a pending claim for this item.");
      }

      const { error: insertError } = await supabase
        .from("claims")
        .insert({
          item_id: item.id,
          item_type: itemType,
          claimant_id: user.id,
          owner_id: item.user_id,
          claim_message: message.trim(),
          status: "pending",
        });

      if (insertError) throw insertError;

      setSuccess("Your claim has been submitted successfully!");
      setMessage("");

      if (onSubmitted) {
        onSubmitted();
      }
    } catch (err) {
      setError(err.message || "Unable to submit your claim.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="claim-page">
      <div className="claim-container">
        <button
          type="button"
          className="claim-back"
          onClick={onBack}
        >
          ← Back
        </button>

        <div className="claim-card">
          <div className="claim-icon">📋</div>

          <h1>Claim Item</h1>

          <p className="claim-subtitle">
            Submit a claim for this {itemType} item.
          </p>

          <div className="claim-item-info">
            <h3>{item.item_name}</h3>
            <p>Category: {item.category || "Not specified"}</p>
            <p>Location: {item.location || "Not specified"}</p>
          </div>

          <form onSubmit={handleSubmit}>
            <label htmlFor="claim-message">
              Why are you claiming this item?
            </label>

            <textarea
              id="claim-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Provide details that can help verify your claim..."
              rows="5"
              required
            />

            {error && (
              <p className="claim-error">{error}</p>
            )}

            {success && (
              <p className="claim-success">{success}</p>
            )}

            <button
              type="submit"
              className="claim-submit"
              disabled={loading}
            >
              {loading ? "Submitting..." : "Submit Claim"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default ClaimItem;