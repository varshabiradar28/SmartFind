import { useEffect, useState } from "react";
import { supabase } from "./lib/supabaseClient";
import "./EditReport.css";

function EditReport({ item, itemType, onBack, onSaved }) {
  const [formData, setFormData] = useState({
    item_name: "",
    category: "",
    description: "",
    location: "",
    reportDate: "",
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const tableName =
    itemType === "lost" ? "lost_items" : "found_items";

  const dateColumn =
    itemType === "lost" ? "lost_date" : "found_date";

  useEffect(() => {
    if (!item) return;

    setFormData({
      item_name: item.item_name || "",
      category: item.category || "",
      description: item.description || "",
      location: item.location || "",
      reportDate: item[dateColumn]
        ? item[dateColumn].slice(0, 10)
        : "",
    });
  }, [item, dateColumn]);

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");

    if (!item?.id) {
      setMessage("Report details are missing.");
      return;
    }

    if (
      !formData.item_name.trim() ||
      !formData.category ||
      !formData.location.trim()
    ) {
      setMessage("Please fill in all required fields.");
      return;
    }

    setLoading(true);

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;

      if (!user) {
        throw new Error("Please log in again.");
      }

      const updatedData = {
        item_name: formData.item_name.trim(),
        category: formData.category,
        description: formData.description.trim(),
        location: formData.location.trim(),
        [dateColumn]: formData.reportDate || null,
      };

      const { data, error } = await supabase
        .from(tableName)
        .update(updatedData)
        .eq("id", item.id)
        .eq("user_id", user.id)
        .select()
        .single();

      if (error) throw error;

      setMessage("Report updated successfully!");

      if (onSaved) {
        onSaved(data);
      }
    } catch (error) {
      setMessage(error.message || "Unable to update report.");
    } finally {
      setLoading(false);
    }
  }

  if (!item) {
    return (
      <div className="edit-report-page">
        <p>Report not found.</p>
        <button onClick={onBack}>Go Back</button>
      </div>
    );
  }

  return (
    <div className="edit-report-page">
      <div className="edit-report-container">
        <button
          type="button"
          className="edit-back-button"
          onClick={onBack}
        >
          ← Back
        </button>

        <div className="edit-report-card">
          <h1>Edit Report</h1>

          <p className="edit-subtitle">
            Update your {itemType} item information.
          </p>

          <form onSubmit={handleSubmit}>
            <label>Item Name *</label>
            <input
              type="text"
              name="item_name"
              value={formData.item_name}
              onChange={handleChange}
              required
            />

            <label>Category *</label>
            <select
              name="category"
              value={formData.category}
              onChange={handleChange}
              required
            >
              <option value="">Select Category</option>
<option value="Electronics">Electronics</option>
<option value="Wallet">Wallet</option>
<option value="ID Cards">ID Cards</option>
<option value="Documents">Documents</option>
<option value="Books">Books</option>
<option value="Bags">Bags</option>
<option value="Keys">Keys</option>
<option value="Clothing">Clothing</option>
<option value="Jewellery">Jewellery</option>
<option value="Accessories">Accessories</option>
<option value="Other">Other</option>
            </select>

            <label>Description</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows="4"
            />

            <label>Location *</label>
            <input
              type="text"
              name="location"
              value={formData.location}
              onChange={handleChange}
              required
            />

            <label>
              {itemType === "lost" ? "Lost Date" : "Found Date"}
            </label>
            <input
              type="date"
              name="reportDate"
              value={formData.reportDate}
              onChange={handleChange}
            />

            {message && (
              <p className="edit-message">{message}</p>
            )}

            <div className="edit-button-group">
              <button
                type="submit"
                className="edit-save-button"
                disabled={loading}
              >
                {loading ? "Saving..." : "Save Changes"}
              </button>

              <button
                type="button"
                className="edit-cancel-button"
                onClick={onBack}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default EditReport;