import { useState } from "react";
import { supabase } from "./lib/supabaseClient";
import "./ReportFound.css";

export default function ReportFound({ onBack }) {
  const [itemName, setItemName] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [foundDate, setFoundDate] = useState("");
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();

    setLoading(true);
    setMessage("");
    setError("");

    let uploadedImageUrl = null;

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError) throw userError;

      const user = userData.user;

      if (!user) {
        throw new Error("Please log in before reporting a found item.");
      }

      // Upload photo to Supabase Storage
      if (image) {
        const safeFileName = image.name.replace(
          /[^a-zA-Z0-9._-]/g,
          "_"
        );

        const filePath =
          `${user.id}/${Date.now()}-${safeFileName}`;

        const { error: uploadError } = await supabase.storage
          .from("item-images")
          .upload(filePath, image);

        if (uploadError) throw uploadError;

        const { data: publicUrlData } = supabase.storage
          .from("item-images")
          .getPublicUrl(filePath);

        uploadedImageUrl = publicUrlData.publicUrl;
      }

      // Save found item details in Supabase
      const { error: insertError } = await supabase
        .from("found_items")
        .insert([
          {
            user_id: user.id,
            item_name: itemName.trim(),
            description: description.trim(),
            category,
            image_url: uploadedImageUrl,
            location: location.trim(),
            found_date: foundDate,
          },
        ]);

      if (insertError) throw insertError;

      setMessage("Your found item has been reported successfully!");

      setItemName("");
      setCategory("");
      setDescription("");
      setLocation("");
      setFoundDate("");
      setImage(null);

      event.target.reset();

    } catch (err) {
      console.error("Report Found Error:", err);
      setError(err.message || "Unable to submit your report.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="report-found-page">
      <div className="report-found-card">

        <button
          type="button"
          className="found-back-button"
          onClick={onBack}
        >
          ← Back
        </button>

        <p className="found-eyebrow">SMARTFIND COMMUNITY</p>

        <h1>Report a Found Item</h1>

        <p className="found-subtitle">
          Help someone find their missing belonging.
          Share the details of the item you found.
        </p>

        <form onSubmit={handleSubmit}>

          <label>Item Name</label>
          <input
            type="text"
            placeholder="Example: Black wallet"
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
            required
          />

          <label>Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            required
          >
            <option value="">Select category</option>
            <option value="Electronics">Electronics</option>
            <option value="Documents">Documents</option>
            <option value="Bags">Bags</option>
            <option value="Clothing">Clothing</option>
            <option value="Jewellery">Jewellery</option>
            <option value="Keys">Keys</option>
            <option value="Accessories">Accessories</option>
            <option value="Other">Other</option>
          </select>

          <label>Description</label>
          <textarea
            placeholder="Describe the item, its colour, brand or other details..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows="4"
            required
          />

          <label>Location Where You Found It</label>
          <input
            type="text"
            placeholder="Enter the location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            required
          />

          <label>Date Found</label>
          <input
            type="date"
            value={foundDate}
            onChange={(e) => setFoundDate(e.target.value)}
            max={new Date().toISOString().split("T")[0]}
            required
          />

          <label>Upload Item Photo</label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setImage(e.target.files?.[0] || null)}
          />

          {image && (
            <p className="found-file-name">
              Selected photo: {image.name}
            </p>
          )}

          {error && (
            <p className="found-error">{error}</p>
          )}

          {message && (
            <p className="found-success">{message}</p>
          )}

          <button
            type="submit"
            className="found-submit-button"
            disabled={loading}
          >
            {loading ? "Submitting..." : "Submit Found Item"}
          </button>

        </form>
      </div>
    </div>
  );
}